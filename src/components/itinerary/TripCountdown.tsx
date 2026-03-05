import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Clock, Plane } from "lucide-react";

interface TripCountdownProps {
  startDate: string;
  tripName: string;
}

export function TripCountdown({ startDate, tripName }: TripCountdownProps) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [isPast, setIsPast] = useState(false);

  useEffect(() => {
    const calculate = () => {
      const now = new Date().getTime();
      const target = new Date(startDate).getTime();
      const diff = target - now;

      if (diff <= 0) {
        setIsPast(true);
        return;
      }

      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000),
      });
    };

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [startDate]);

  if (isPast) {
    return (
      <Card className="p-4 bg-gradient-to-r from-secondary/10 to-peacock/10 border-secondary/20">
        <div className="flex items-center gap-2 text-secondary font-medium">
          <Plane className="h-5 w-5" />
          <span>Your trip is underway! 🎉</span>
        </div>
      </Card>
    );
  }

  const units = [
    { label: "Days", value: timeLeft.days },
    { label: "Hours", value: timeLeft.hours },
    { label: "Mins", value: timeLeft.minutes },
    { label: "Secs", value: timeLeft.seconds },
  ];

  return (
    <Card className="p-4 bg-gradient-to-r from-primary/10 via-marigold/10 to-primary/5 border-primary/20">
      <div className="flex items-center gap-2 mb-3">
        <Clock className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium text-muted-foreground">Countdown to {tripName}</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {units.map((unit) => (
          <div key={unit.label} className="text-center">
            <div className="text-2xl md:text-3xl font-bold text-gradient-primary tabular-nums">
              {String(unit.value).padStart(2, "0")}
            </div>
            <div className="text-xs text-muted-foreground">{unit.label}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}
