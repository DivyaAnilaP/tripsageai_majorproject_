import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, Users, MapPin, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { SharedTripChat } from "@/components/shared-trip/SharedTripChat";
import { SharedGroupInviteCode } from "@/components/shared-trip/SharedGroupInviteCode";
import { LiveLocationMap } from "@/components/shared-trip/LiveLocationMap";
import { format } from "date-fns";

interface SharedGroup {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  trip: {
    id: string;
    destination: string;
    start_date: string;
    end_date: string;
    status: string;
  };
}

interface Participant {
  id: string;
  representative_name: string | null;
  family_group: {
    name: string;
  };
  opted_in_at: string;
}

export default function SharedTripPage() {
  const { groupId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [sharedGroup, setSharedGroup] = useState<SharedGroup | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isParticipant, setIsParticipant] = useState(false);

  useEffect(() => {
    if (groupId && user) {
      fetchSharedGroup();
    }
  }, [groupId, user]);

  const fetchSharedGroup = async () => {
    try {
      // Fetch shared group with trip details
      const { data: group, error: groupError } = await supabase
        .from('shared_trip_groups')
        .select(`
          id, name, description, is_active, created_at,
          group_trips(id, destination, start_date, end_date, status)
        `)
        .eq('id', groupId)
        .single();

      if (groupError) throw groupError;

      setSharedGroup({
        ...group,
        trip: group.group_trips as any
      });

      // Fetch participants
      const { data: participantsData } = await supabase
        .from('shared_trip_participants')
        .select(`
          id, representative_name, opted_in_at,
          user_groups(name)
        `)
        .eq('shared_group_id', groupId)
        .eq('is_active', true);

      setParticipants(
        (participantsData || []).map(p => ({
          ...p,
          family_group: p.user_groups as any
        }))
      );

      // Check if current user is participant
      const { data: myParticipation } = await supabase
        .from('shared_trip_participants')
        .select('id')
        .eq('shared_group_id', groupId)
        .eq('representative_user_id', user?.id)
        .eq('is_active', true)
        .single();

      setIsParticipant(!!myParticipation);

    } catch (error) {
      console.error('Error fetching shared group:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p>Please log in to access shared trip communication</p>
        <Button asChild>
          <Link to="/login">Login</Link>
        </Button>
      </div>
    );
  }

  if (!sharedGroup || !isParticipant) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
          <p className="text-muted-foreground mb-6">
            You don't have access to this shared group or it doesn't exist.
          </p>
          <Button asChild variant="outline">
            <Link to="/itineraries">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to My Trips
            </Link>
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Header */}
      <section className="bg-gradient-hero py-12 border-b border-border">
        <div className="container mx-auto px-4">
          <Button asChild variant="ghost" className="mb-4">
            <Link to="/itineraries">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to My Trips
            </Link>
          </Button>

          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <Badge className="mb-3 bg-primary/20 text-primary">
                <Users className="h-3 w-3 mr-1" />
                Relatives Group
              </Badge>
              <h1 className="text-3xl font-bold mb-2">{sharedGroup.name}</h1>
              {sharedGroup.description && (
                <p className="text-muted-foreground">{sharedGroup.description}</p>
              )}
            </div>

            {sharedGroup.trip && (
              <Card className="min-w-[250px]">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span className="font-medium">{sharedGroup.trip.destination}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    <span>
                      {format(new Date(sharedGroup.trip.start_date), 'MMM d')} - 
                      {format(new Date(sharedGroup.trip.end_date), 'MMM d, yyyy')}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Chat + Location Section */}
            <div className="lg:col-span-2 space-y-6">
              {/* Live Location Tracking */}
              <LiveLocationMap sharedGroupId={sharedGroup.id} />

              {/* Chat */}
              <SharedTripChat 
                sharedGroupId={sharedGroup.id}
                tripName={sharedGroup.trip?.destination || sharedGroup.name}
              />
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Invite Code */}
              <SharedGroupInviteCode sharedGroupId={sharedGroup.id} />

              {/* Participants */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Connected Families</CardTitle>
                  <CardDescription>
                    {participants.length} {participants.length === 1 ? 'family' : 'families'} in this group
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {participants.map((p) => (
                      <div 
                        key={p.id}
                        className="flex items-center gap-3 p-2 rounded-lg bg-muted/50"
                      >
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <Users className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">
                            {p.family_group?.name || 'Family'}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {p.representative_name || 'Representative'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Info Card */}
              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <h4 className="font-medium text-sm mb-2">About Relatives Groups</h4>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>• This group is only for this specific trip</li>
                    <li>• SOS and Safety messages are sent via SMS</li>
                    <li>• Your family's private data stays private</li>
                    <li>• Group expires after the trip ends</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
