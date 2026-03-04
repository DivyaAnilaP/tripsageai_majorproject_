import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Plus, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface CreateFamilyGroupProps {
  onCreated: (groupId: string) => void;
}

export function CreateFamilyGroup({ onCreated }: CreateFamilyGroupProps) {
  const { user } = useAuth();
  const [isCreating, setIsCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const handleCreate = async () => {
    if (!user || !groupName.trim() || !phoneNumber.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsCreating(true);
    try {
      // Create the family group
      const { data: group, error: groupError } = await supabase
        .from("user_groups")
        .insert({
          name: groupName.trim(),
          group_type: "family",
          admin_user_id: user.id,
          admin_phone: phoneNumber.trim(),
        })
        .select()
        .single();

      if (groupError) throw groupError;

      // Add the creator as admin member
      const { error: memberError } = await supabase
        .from("user_group_members")
        .insert({
          group_id: group.id,
          user_id: user.id,
          role: "admin",
          phone_number: phoneNumber.trim(),
          display_name: user.user_metadata?.full_name || "Admin",
        });

      if (memberError) throw memberError;

      // Update profile phone if not set
      await supabase
        .from("profiles")
        .update({ phone_number: phoneNumber.trim() })
        .eq("user_id", user.id);

      toast.success("Family group created! You can now use the relatives feature.");
      onCreated(group.id);
    } catch (error: any) {
      console.error("Error creating family group:", error);
      toast.error(error.message || "Failed to create family group");
    } finally {
      setIsCreating(false);
    }
  };

  if (!showForm) {
    return (
      <Card className="p-8 text-center">
        <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
        <p className="text-muted-foreground mb-2">
          You're not part of any family group yet.
        </p>
        <p className="text-sm text-muted-foreground mb-4">
          Create a family group to use the relatives communication feature.
        </p>
        <Button onClick={() => setShowForm(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Family Group
        </Button>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6 space-y-4">
        <h3 className="font-semibold flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          Create Your Family Group
        </h3>
        <div className="space-y-3">
          <div>
            <Label htmlFor="group-name">Group Name</Label>
            <Input
              id="group-name"
              placeholder="e.g., Pantangi Family"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="phone">Your Phone Number</Label>
            <Input
              id="phone"
              placeholder="+91 7032406672"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={handleCreate}
            disabled={isCreating || !groupName.trim() || !phoneNumber.trim()}
            className="gap-2"
          >
            {isCreating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Create Group
          </Button>
          <Button variant="ghost" onClick={() => setShowForm(false)}>
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
