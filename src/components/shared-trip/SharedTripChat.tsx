import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Send, 
  MapPin, 
  AlertTriangle, 
  CheckCircle, 
  Users,
  MessageCircle 
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { format } from "date-fns";

interface Message {
  id: string;
  sender_id: string;
  sender_name: string;
  sender_family_name: string | null;
  message_type: string;
  content: string;
  location_lat: number | null;
  location_lng: number | null;
  created_at: string;
}

interface SharedTripChatProps {
  sharedGroupId: string;
  tripName: string;
}

const MESSAGE_TYPES = [
  { value: 'general', label: 'Message', icon: MessageCircle, color: 'bg-muted' },
  { value: 'arrival', label: 'Arrived', icon: CheckCircle, color: 'bg-green-500/20 text-green-700' },
  { value: 'safety', label: 'Safety', icon: AlertTriangle, color: 'bg-amber-500/20 text-amber-700' },
  { value: 'sos', label: 'SOS', icon: AlertTriangle, color: 'bg-red-500/20 text-red-700' },
];

export function SharedTripChat({ sharedGroupId, tripName }: SharedTripChatProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [messageType, setMessageType] = useState("general");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sharedGroupId) {
      fetchMessages();
      subscribeToMessages();
    }
  }, [sharedGroupId]);

  useEffect(() => {
    // Scroll to bottom on new messages
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchMessages = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('shared_trip_messages')
        .select('*')
        .eq('shared_group_id', sharedGroupId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const subscribeToMessages = () => {
    const channel = supabase
      .channel(`shared-messages-${sharedGroupId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'shared_trip_messages',
          filter: `shared_group_id=eq.${sharedGroupId}`,
        },
        (payload) => {
          setMessages(prev => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;

    setIsSending(true);
    try {
      // Get user profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', user.id)
        .single();

      // Get family name
      const { data: participation } = await supabase
        .from('shared_trip_participants')
        .select('family_group_id, user_groups(name)')
        .eq('shared_group_id', sharedGroupId)
        .eq('representative_user_id', user.id)
        .single();

      const { error } = await supabase
        .from('shared_trip_messages')
        .insert({
          shared_group_id: sharedGroupId,
          sender_id: user.id,
          sender_name: profile?.full_name || 'Anonymous',
          sender_family_name: (participation?.user_groups as any)?.name || null,
          message_type: messageType,
          content: newMessage.trim(),
        });

      if (error) throw error;

      setNewMessage("");
      setMessageType("general");

      // Send SMS notification to other families (via edge function)
      if (messageType === 'sos' || messageType === 'safety') {
        await supabase.functions.invoke('send-shared-notification', {
          body: {
            shared_group_id: sharedGroupId,
            message_type: messageType,
            content: newMessage.trim(),
          }
        });
      }

    } catch (error: any) {
      console.error('Error sending message:', error);
      toast.error("Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const getMessageTypeConfig = (type: string) => {
    return MESSAGE_TYPES.find(t => t.value === type) || MESSAGE_TYPES[0];
  };

  return (
    <Card className="flex flex-col h-[500px]">
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5 text-primary" />
            Relatives Chat
          </CardTitle>
          <Badge variant="secondary">{tripName}</Badge>
        </div>
      </CardHeader>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        {isLoading ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2">
            <MessageCircle className="h-12 w-12 opacity-20" />
            <p>No messages yet</p>
            <p className="text-sm">Start the conversation with your relatives!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => {
              const typeConfig = getMessageTypeConfig(msg.message_type);
              const isOwn = msg.sender_id === user?.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                >
                  <div className={`max-w-[80%] rounded-lg p-3 ${
                    isOwn 
                      ? 'bg-primary text-primary-foreground' 
                      : msg.message_type === 'sos' 
                        ? 'bg-red-500/20 border border-red-500/30'
                        : msg.message_type === 'safety'
                          ? 'bg-amber-500/20 border border-amber-500/30'
                          : 'bg-muted'
                  }`}>
                    <div className="flex items-center gap-2 text-xs opacity-75 mb-1">
                      <span className="font-medium">{msg.sender_name}</span>
                      {msg.sender_family_name && (
                        <>
                          <span>•</span>
                          <span>{msg.sender_family_name}</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm">{msg.content}</p>
                    {msg.message_type !== 'general' && (
                      <Badge 
                        variant="outline" 
                        className={`mt-2 text-xs ${typeConfig.color}`}
                      >
                        {typeConfig.label}
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground mt-1">
                    {format(new Date(msg.created_at), 'HH:mm')}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      <CardContent className="border-t pt-4">
        {/* Quick action buttons */}
        <div className="flex gap-2 mb-3">
          {MESSAGE_TYPES.map((type) => (
            <Button
              key={type.value}
              variant={messageType === type.value ? "default" : "outline"}
              size="sm"
              className="flex-1 text-xs"
              onClick={() => setMessageType(type.value)}
            >
              <type.icon className="h-3 w-3 mr-1" />
              {type.label}
            </Button>
          ))}
        </div>

        <form onSubmit={sendMessage} className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={
              messageType === 'sos' 
                ? "Describe emergency..." 
                : messageType === 'safety'
                  ? "Safety update..."
                  : "Type a message..."
            }
            disabled={isSending}
            className={messageType === 'sos' ? 'border-red-500' : ''}
          />
          <Button type="submit" disabled={isSending || !newMessage.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
