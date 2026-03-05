import { useState, useEffect, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Quote, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

interface QuoteData {
  quote: string;
  author: string;
}

const fallbackQuote: QuoteData = {
  quote: "The world is a book, and those who do not travel read only one page.",
  author: "Saint Augustine",
};

export function AITravelQuote() {
  const [currentQuote, setCurrentQuote] = useState<QuoteData>(fallbackQuote);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const fetchQuote = useCallback(async () => {
    setIsLoading(true);
    setIsAnimating(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-travel-quote");
      if (!error && data?.quote) {
        setTimeout(() => {
          setCurrentQuote({ quote: data.quote, author: data.author });
          setIsAnimating(false);
        }, 300);
      } else {
        setIsAnimating(false);
      }
    } catch {
      setIsAnimating(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQuote();
  }, [fetchQuote]);

  return (
    <Card className="relative overflow-hidden bg-gradient-to-br from-card via-card to-primary/5 border-border/50 p-6 md:p-8">
      <div className="absolute top-4 left-4 opacity-10">
        <Quote className="h-16 w-16 text-primary" />
      </div>
      <div
        className={`relative z-10 text-center transition-all duration-300 ${
          isAnimating ? "opacity-0 translate-y-2" : "opacity-100 translate-y-0"
        }`}
      >
        <p className="text-lg md:text-xl italic text-foreground mb-3 leading-relaxed">
          "{currentQuote.quote}"
        </p>
        <p className="text-sm text-muted-foreground font-medium">— {currentQuote.author}</p>
      </div>
      <div className="flex justify-center mt-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={fetchQuote}
          disabled={isLoading}
          className="gap-1.5 text-muted-foreground hover:text-primary"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          New Quote
        </Button>
      </div>
    </Card>
  );
}
