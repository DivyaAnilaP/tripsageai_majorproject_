import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Mail, Send, Sparkles, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export function NewsletterSubscription() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    setIsSubmitting(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('subscribe-newsletter', {
        body: { email }
      });

      if (error) {
        console.error('Newsletter subscription error:', error);
        toast.error(error.message || "Failed to subscribe. Please try again.");
        setIsSubmitting(false);
        return;
      }

      if (data?.success) {
        setIsSubscribed(true);
        toast.success("Welcome aboard! 🎉 Check your inbox for a welcome email.");
        setEmail("");
      } else {
        toast.error(data?.error || "Failed to subscribe. Please try again.");
      }
    } catch (error) {
      console.error('Newsletter error:', error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10 border-primary/20 overflow-hidden relative">
      <div className="absolute inset-0 bg-grid-pattern opacity-5" />
      <CardContent className="p-8 relative">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-primary mb-4 shadow-lg">
            <Mail className="h-8 w-8 text-primary-foreground" />
          </div>
          <h3 className="text-2xl font-bold mb-2">
            Stay in the <span className="text-gradient-primary">Loop</span>
          </h3>
          <p className="text-muted-foreground max-w-md mx-auto">
            Get exclusive travel tips, AI-curated destination guides, and special offers delivered to your inbox.
          </p>
        </div>

        {isSubscribed ? (
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
              <Check className="h-6 w-6 text-green-500" />
            </div>
            <p className="text-green-500 font-medium">You're all set! Check your inbox for a welcome email.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <div className="relative flex-1">
              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-4 pr-4 h-12 bg-background/80 backdrop-blur-sm border-primary/20 focus:border-primary"
              />
            </div>
            <Button 
              type="submit" 
              disabled={isSubmitting}
              className="h-12 px-6 bg-gradient-primary hover:opacity-90 gap-2"
            >
              {isSubmitting ? (
                <>
                  <Sparkles className="h-4 w-4 animate-spin" />
                  Subscribing...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Subscribe
                </>
              )}
            </Button>
          </form>
        )}

        <p className="text-xs text-muted-foreground text-center mt-4">
          No spam, ever. Unsubscribe anytime. 🌍
        </p>
      </CardContent>
    </Card>
  );
}
