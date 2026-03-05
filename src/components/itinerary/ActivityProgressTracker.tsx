import { useState, useEffect, useCallback } from "react";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { CheckCircle2, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface ActivityProgressTrackerProps {
  itineraryId: string;
  totalActivities: number;
}

export function ActivityProgressTracker({ itineraryId, totalActivities }: ActivityProgressTrackerProps) {
  const { user } = useAuth();
  const [completedCount, setCompletedCount] = useState(0);

  const fetchProgress = useCallback(async () => {
    if (!user) return;
    const { count } = await supabase
      .from("activity_completions")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("itinerary_id", itineraryId);
    setCompletedCount(count || 0);
  }, [user, itineraryId]);

  useEffect(() => {
    fetchProgress();
    // Listen for same-tab toggle events
    const handler = () => fetchProgress();
    window.addEventListener("activity-toggled", handler);
    return () => window.removeEventListener("activity-toggled", handler);
  }, [fetchProgress]);

  if (totalActivities === 0) return null;

  const percentage = Math.round((completedCount / totalActivities) * 100);
  const isComplete = completedCount === totalActivities && totalActivities > 0;

  return (
    <Card
      className={`p-4 transition-all ${
        isComplete
          ? "bg-gradient-to-r from-secondary/10 to-peacock/10 border-secondary/30"
          : "bg-card"
      }`}
    >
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
