import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Quote, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

const fallbackQuotes = [
  { quote: "The world is a book, and those who do not travel read only one page.", author: "Saint Augustine" },
  { quote: "Not all those who wander are lost.", author: "J.R.R. Tolkien" },
  { quote: "Travel makes one modest. You see what a tiny place you occupy in the world.", author: "Gustave Flaubert" },
  { quote: "Life is either a daring adventure or nothing at all.", author: "Helen Keller" },
  { quote: "To travel is to discover that everyone is wrong about other countries.", author: "Aldous Huxley" },
  { quote: "A journey of a thousand miles begins with a single step.", author: "Lao Tzu" },
  { quote: "The real voyage of discovery consists not in seeking new landscapes, but in having new eyes.", author: "Marcel Proust" },
  { quote: "Once a year, go someplace you've never been before.", author: "Dalai Lama" },
];

export function AITravelQuote() {
  const [currentQuote, setCurrentQuote] = useState(fallbackQuotes[0]);
  const [isAnimating, setIsAnimating] = useState(false);

  const getRandomQuote = () => {
    setIsAnimating(true);
    setTimeout(() => {
      const randomIndex = Math.floor(Math.random() * fallbackQuotes.length);
      setCurrentQuote(fallbackQuotes[randomIndex]);
      setIsAnimating(false);
    }, 300);
  };

  useEffect(() => {
    const randomIndex = Math.floor(Math.random() * fallbackQuotes.length);
    setCurrentQuote(fallbackQuotes[randomIndex]);
  }, []);

  return (
    <Card className="relative overflow-hidden bg-gradient-to-br from-card via-card to-primary/5 border-border/50 p-6 md:p-8">
      <div className="absolute top-4 left-4 opacity-10">
        <Quote className="h-16 w-16 text-primary" />
      </div>
      <div className={`relative z-10 text-center transition-all duration-300 ${isAnimating ? "opacity-0 translate-y-2" : "opacity-100 translate-y-0"}`}>
        <p className="text-lg md:text-xl italic text-foreground mb-3 leading-relaxed">
          "{currentQuote.quote}"
        </p>
        <p className="text-sm text-muted-foreground font-medium">
          — {currentQuote.author}
        </p>
      </div>
      <div className="flex justify-center mt-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={getRandomQuote}
          className="gap-1.5 text-muted-foreground hover:text-primary"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isAnimating ? "animate-spin" : ""}`} />
          New Quote
        </Button>
      </div>
    </Card>
  );
}
