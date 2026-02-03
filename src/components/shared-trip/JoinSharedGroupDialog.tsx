import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Link2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface JoinSharedGroupDialogProps {
  familyGroupId: string;
  onJoined?: (groupId: string) => void;
}

export function JoinSharedGroupDialog({ familyGroupId, onJoined }: JoinSharedGroupDialogProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleJoin = async () => {
    if (!inviteCode.trim() || !user || !familyGroupId) return;

    setIsLoading(true);
    try {
      // Find shared group by invite code
      const { data: sharedGroup, error: findError } = await supabase
        .from('shared_trip_groups')
        .select('id, name, is_active')
        .eq('invite_code', inviteCode.toUpperCase().trim())
        .eq('is_active', true)
        .single();

      if (findError || !sharedGroup) {
        toast.error("Invalid or expired invite code");
        return;
      }

      // Get user profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('phone_number, full_name')
        .eq('user_id', user.id)
        .single();

      if (!profile?.phone_number) {
        toast.error("Please add your phone number in profile settings first");
        return;
      }

      // Check if already participating
      const { data: existing } = await supabase
        .from('shared_trip_participants')
        .select('id')
        .eq('shared_group_id', sharedGroup.id)
        .eq('family_group_id', familyGroupId)
        .single();

      if (existing) {
        toast.info("Your family is already part of this shared group");
        setOpen(false);
        onJoined?.(sharedGroup.id);
        return;
      }

      // Join the shared group
      const { error: joinError } = await supabase
        .from('shared_trip_participants')
        .insert({
          shared_group_id: sharedGroup.id,
          family_group_id: familyGroupId,
          representative_user_id: user.id,
          representative_phone: profile.phone_number,
          representative_name: profile.full_name || 'Family Representative',
          is_active: true,
        });

      if (joinError) throw joinError;

      toast.success(`Joined "${sharedGroup.name}" successfully!`);
      setOpen(false);
      setInviteCode("");
      onJoined?.(sharedGroup.id);

    } catch (error: any) {
      console.error('Error joining shared group:', error);
      toast.error(error.message || "Failed to join shared group");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Link2 className="h-4 w-4" />
          Join Relatives Group
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Join a Shared Relatives Group
          </DialogTitle>
          <DialogDescription>
            Enter the invite code shared by another family to join their trip communication group.
            You'll be able to send and receive messages with all participating families.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="invite-code">Invite Code</Label>
            <Input
              id="invite-code"
              placeholder="Enter 6-character code (e.g., ABC123)"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              maxLength={6}
              className="text-center text-lg tracking-widest font-mono"
            />
          </div>

          <div className="bg-muted/50 p-3 rounded-lg text-sm text-muted-foreground">
            <p className="font-medium mb-1">What happens when you join?</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>You'll see messages from other families in this trip</li>
              <li>Your family can send updates to everyone</li>
              <li>Important alerts (SOS/Safety) are sent via SMS</li>
              <li>You can leave anytime - your family data stays private</li>
            </ul>
          </div>

          <Button 
            onClick={handleJoin} 
            className="w-full" 
            disabled={isLoading || inviteCode.length < 6}
          >
            {isLoading ? "Joining..." : "Join Group"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
