import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Copy, Share2, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface SharedGroupInviteCodeProps {
  sharedGroupId: string;
}

export function SharedGroupInviteCode({ sharedGroupId }: SharedGroupInviteCodeProps) {
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [participantCount, setParticipantCount] = useState(0);

  useEffect(() => {
    if (sharedGroupId) {
      fetchInviteCode();
    }
  }, [sharedGroupId]);

  const fetchInviteCode = async () => {
    try {
      const { data } = await supabase
        .from('shared_trip_groups')
        .select('invite_code')
        .eq('id', sharedGroupId)
        .single();

      if (data) {
        setInviteCode(data.invite_code);
      }

      // Get participant count
      const { count } = await supabase
        .from('shared_trip_participants')
        .select('*', { count: 'exact', head: true })
        .eq('shared_group_id', sharedGroupId)
        .eq('is_active', true);

      setParticipantCount(count || 0);
    } catch (error) {
      console.error('Error fetching invite code:', error);
    }
  };

  const copyCode = async () => {
    if (!inviteCode) return;

    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      toast.success("Invite code copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error("Failed to copy code");
    }
  };

  const shareCode = async () => {
    if (!inviteCode) return;

    const shareText = `Join our relatives travel group! Use code: ${inviteCode}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join Relatives Travel Group',
          text: shareText,
        });
      } catch (error) {
        // User cancelled or share failed, fallback to copy
        copyCode();
      }
    } else {
      copyCode();
    }
  };

  if (!inviteCode) return null;

  return (
    <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Share2 className="h-4 w-4 text-primary" />
          Share with Relatives
        </CardTitle>
        <CardDescription>
          Invite other families to join this shared group
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3">
          <div className="flex-1 bg-background rounded-lg p-3 text-center">
            <span className="text-2xl font-mono font-bold tracking-[0.3em] text-primary">
              {inviteCode}
            </span>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={copyCode}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
            <Button variant="default" size="icon" onClick={shareCode}>
              <Share2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="secondary">{participantCount} families joined</Badge>
          <span>•</span>
          <span>Code expires when trip ends</span>
        </div>
      </CardContent>
    </Card>
  );
}
