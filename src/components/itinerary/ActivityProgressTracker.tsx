import { useState, useEffect } from "react";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { CheckCircle2, Circle, Trophy } from "lucide-react";

interface ActivityProgressTrackerProps {
  itineraryId: string;
  totalActivities: number;
}

export function ActivityProgressTracker({ itineraryId, totalActivities }: ActivityProgressTrackerProps) {
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    const key = `activity-progress-${itineraryId}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setCompletedCount(Object.values(parsed).filter(Boolean).length);
      } catch {}
    }

    // Listen for storage changes from ActivityCheckbox
    const handler = () => {
      const updated = localStorage.getItem(key);
      if (updated) {
        try {
          const parsed = JSON.parse(updated);
          setCompletedCount(Object.values(parsed).filter(Boolean).length);
        } catch {}
      }
    };

    window.addEventListener("storage", handler);
    // Custom event for same-tab updates
    window.addEventListener("activity-toggled", handler);
    return () => {
      window.removeEventListener("storage", handler);
      window.removeEventListener("activity-toggled", handler);
    };
  }, [itineraryId]);

  if (totalActivities === 0) return null;

  const percentage = Math.round((completedCount / totalActivities) * 100);
  const isComplete = completedCount === totalActivities;

  return (
    <Card className={`p-4 transition-all ${isComplete ? "bg-gradient-to-r from-secondary/10 to-peacock/10 border-secondary/30" : "bg-card"}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {isComplete ? (
            <Trophy className="h-5 w-5 text-marigold" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-primary" />
          )}
          <span className="text-sm font-medium">
            {isComplete ? "All activities completed! 🎉" : "Trip Progress"}
          </span>
        </div>
        <span className="text-sm text-muted-foreground">
          {completedCount}/{totalActivities}
        </span>
      </div>
      <Progress value={percentage} className="h-2" />
      <p className="text-xs text-muted-foreground mt-1">{percentage}% complete</p>
    </Card>
  );
}
