import { useState, useEffect } from "react";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Share2, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface SharedTripToggleProps {
  itineraryId: string;
  tripName: string;
  destinationName?: string;
  familyGroupId: string;
  onSharedGroupCreated?: (groupId: string | null) => void;
}

export function SharedTripToggle({ 
  itineraryId, 
  tripName,
  destinationName,
  familyGroupId,
  onSharedGroupCreated 
}: SharedTripToggleProps) {
  const { user } = useAuth();
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [participantCount, setParticipantCount] = useState(0);

  useEffect(() => {
    if (itineraryId && user) {
      checkExistingSharedGroup();
    }
  }, [itineraryId, user]);

  const checkExistingSharedGroup = async () => {
    try {
      // Find group_trip for this itinerary in user's family group
      const { data: groupTrip } = await supabase
        .from('group_trips')
        .select('id')
        .eq('group_id', familyGroupId)
        .eq('destination', destinationName || tripName)
        .limit(1)
        .maybeSingle();

      if (!groupTrip) {
        setIsLoading(false);
        return;
      }

      // Check if a shared group exists for this group_trip
      const { data: sharedGroup } = await supabase
        .from('shared_trip_groups')
        .select('id, is_active')
        .eq('trip_id', groupTrip.id)
        .maybeSingle();

      if (sharedGroup) {
        // Check if current user is participating
        const { data: participation } = await supabase
          .from('shared_trip_participants')
          .select('id, is_active')
          .eq('shared_group_id', sharedGroup.id)
          .eq('representative_user_id', user?.id)
          .maybeSingle();

        const active = !!participation?.is_active;
        setIsEnabled(active);

        if (active) {
          onSharedGroupCreated?.(sharedGroup.id);
        }

        // Get participant count
        const { count } = await supabase
          .from('shared_trip_participants')
          .select('*', { count: 'exact', head: true })
          .eq('shared_group_id', sharedGroup.id)
          .eq('is_active', true);

        setParticipantCount(count || 0);
      }
    } catch (error) {
      console.error('Error checking shared group:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle = async (enabled: boolean) => {
    if (!user || !familyGroupId) {
      toast.error("Please ensure you're logged in and part of a family group");
      return;
    }

    setIsLoading(true);

    try {
      // Get user profile for phone number
      const { data: profile } = await supabase
        .from('profiles')
        .select('phone_number, full_name')
        .eq('user_id', user.id)
        .single();

      if (!profile?.phone_number) {
        toast.error("Please add your phone number in profile settings first");
        setIsLoading(false);
        return;
      }

      if (enabled) {
        // Step 1: Find or create a group_trip for this itinerary
        let groupTripId: string;

        const { data: existingTrip } = await supabase
          .from('group_trips')
          .select('id')
          .eq('group_id', familyGroupId)
          .eq('destination', destinationName || tripName)
          .limit(1)
          .maybeSingle();

        if (existingTrip) {
          groupTripId = existingTrip.id;
        } else {
          const today = new Date().toISOString().split('T')[0];
          const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

          const { data: newTrip, error: tripError } = await supabase
            .from('group_trips')
            .insert({
              group_id: familyGroupId,
              destination: destinationName || tripName,
              start_date: today,
              end_date: nextWeek,
              created_by: user.id,
              status: 'planned',
            })
            .select()
            .single();

          if (tripError) throw tripError;
          groupTripId = newTrip.id;
        }

        // Step 2: Find or create shared_trip_group
        let sharedGroupId: string;

        const { data: existingShared } = await supabase
          .from('shared_trip_groups')
          .select('id')
          .eq('trip_id', groupTripId)
          .maybeSingle();

        if (existingShared) {
          sharedGroupId = existingShared.id;
        } else {
          const { data: newShared, error: sharedError } = await supabase
            .from('shared_trip_groups')
            .insert({
              trip_id: groupTripId,
              name: `Shared Group - ${tripName}`,
              description: `Cross-family communication for ${tripName}`,
              created_by: user.id,
            })
            .select()
            .single();

          if (sharedError) throw sharedError;
          sharedGroupId = newShared.id;
        }

        // Step 3: Opt-in the family
        const { error: optInError } = await supabase
          .from('shared_trip_participants')
          .upsert({
            shared_group_id: sharedGroupId,
            family_group_id: familyGroupId,
            representative_user_id: user.id,
            representative_phone: profile.phone_number,
            representative_name: profile.full_name || 'Family Representative',
            is_active: true,
          }, {
            onConflict: 'shared_group_id,family_group_id'
          });

        if (optInError) throw optInError;

        setIsEnabled(true);
        setParticipantCount(prev => prev + 1);
        toast.success("You've joined the shared relatives group!");
        onSharedGroupCreated?.(sharedGroupId);

      } else {
        // Opt-out: find the shared group first
        const { data: groupTrip } = await supabase
          .from('group_trips')
          .select('id')
          .eq('group_id', familyGroupId)
          .eq('destination', destinationName || tripName)
          .limit(1)
          .maybeSingle();

        if (groupTrip) {
          const { data: sharedGroup } = await supabase
            .from('shared_trip_groups')
            .select('id')
            .eq('trip_id', groupTrip.id)
            .maybeSingle();

          if (sharedGroup) {
            await supabase
              .from('shared_trip_participants')
              .update({ is_active: false })
              .eq('shared_group_id', sharedGroup.id)
              .eq('representative_user_id', user.id);
          }
        }

        setIsEnabled(false);
        setParticipantCount(prev => Math.max(0, prev - 1));
        toast.success("You've left the shared relatives group");
        onSharedGroupCreated?.(null);
      }

    } catch (error: any) {
      console.error('Error toggling shared group:', error);
      toast.error(error.message || "Failed to update shared group");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="border-dashed border-2 animate-pulse">
        <CardContent className="p-6">
          <div className="h-16 bg-muted rounded" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`border-2 transition-all ${isEnabled ? 'border-primary bg-primary/5' : 'border-dashed'}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${isEnabled ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
              <Users className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">Relatives Communication</CardTitle>
              <CardDescription>
                Optional shared group for this trip
              </CardDescription>
            </div>
          </div>
          <Switch
            checked={isEnabled}
            onCheckedChange={handleToggle}
            disabled={isLoading}
          />
        </div>
      </CardHeader>

      {isEnabled && (
        <CardContent className="pt-0">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Share2 className="h-4 w-4" />
              <span>{participantCount} {participantCount === 1 ? 'family' : 'families'} connected</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MessageCircle className="h-4 w-4" />
              <span>Messages sent to all opted-in families</span>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
