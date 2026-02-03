import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Mail, Loader2, FileText, CheckCircle } from "lucide-react";

interface ExportToEmailProps {
  itineraryId: string;
  itineraryTitle: string;
}

export function ExportToEmail({ itineraryId, itineraryTitle }: ExportToEmailProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(user?.email || "");
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleExport = async () => {
    if (!email.trim()) {
      toast({
        title: "Email required",
        description: "Please enter an email address",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setSuccess(false);

    try {
      const { data, error } = await supabase.functions.invoke("export-itinerary-pdf", {
        body: {
          itineraryId,
          recipientEmail: email.trim(),
          userName: user?.user_metadata?.full_name || "Traveler",
        },
      });

      if (error) throw error;

      setSuccess(true);
      toast({
        title: "Itinerary Sent! ✈️",
        description: `Your itinerary has been sent to ${email}`,
      });

      setTimeout(() => {
        setOpen(false);
        setSuccess(false);
      }, 2000);
    } catch (error: any) {
      console.error("Export error:", error);
      toast({
        title: "Export Failed",
        description: error.message || "Failed to send itinerary. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Mail className="h-4 w-4" />
          Export to Email
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Export Itinerary
          </DialogTitle>
          <DialogDescription>
            Send "{itineraryTitle}" to your email as a beautifully formatted document.
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="flex flex-col items-center py-8 animate-fade-in">
            <CheckCircle className="h-16 w-16 text-primary mb-4" />
            <p className="text-lg font-medium">Sent Successfully!</p>
            <p className="text-sm text-muted-foreground">Check your inbox</p>
          </div>
        ) : (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Email Address</label>
              <Input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="bg-muted/50 rounded-lg p-3 text-sm space-y-2">
              <p className="font-medium">What's included:</p>
              <ul className="text-muted-foreground space-y-1">
                <li>✓ Complete day-by-day itinerary</li>
                <li>✓ All activities with details</li>
                <li>✓ AI-generated highlights & tips</li>
                <li>✓ Budget breakdown</li>
              </ul>
            </div>

            <Button
              onClick={handleExport}
              disabled={isLoading || !email.trim()}
              className="w-full"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4 mr-2" />
                  Send to Email
                </>
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
