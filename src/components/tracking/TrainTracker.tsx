import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Train, MapPin, Clock, RefreshCw, Gauge, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface TrainData {
  trainNumber: string;
  trainName: string;
  currentStation: string;
  nextStation?: string;
  currentStatus: string;
  delay: number;
  lastUpdated: string;
  expectedArrival: string;
  route: Array<{ station: string; arrived: boolean; scheduled: string }>;
  platform: number | string;
  speed?: string;
  source: string;
}

export function TrainTracker() {
  const [trainNumber, setTrainNumber] = useState("");
  const [searchTrain, setSearchTrain] = useState("");

  const { data: trainData, isLoading, refetch, isError } = useQuery({
    queryKey: ["train-tracking", searchTrain],
    queryFn: async () => {
      if (!searchTrain) return null;
      const { data, error } = await supabase.functions.invoke("track-train", {
        body: { trainNumber: searchTrain, date: new Date().toISOString().split("T")[0] },
      });
      if (error) throw error;
      return data as TrainData;
    },
    enabled: !!searchTrain,
    refetchInterval: 60000, // Refresh every minute
  });

  const handleSearch = () => {
    if (trainNumber.trim()) {
      setSearchTrain(trainNumber.trim());
    }
  };

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          <Train className="h-5 w-5 text-primary" />
          Live Train Tracking
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder="Enter train number (e.g., 12301)"
            value={trainNumber}
            onChange={(e) => setTrainNumber(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="flex-1"
          />
          <Button onClick={handleSearch} disabled={isLoading}>
            {isLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : "Track"}
          </Button>
        </div>

        {trainData && (
          <div className="space-y-4 animate-fade-in">
            {/* Train Info Header */}
            <div className="bg-gradient-to-r from-primary/10 to-secondary/10 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-lg">{trainData.trainName}</h3>
                  <p className="text-sm text-muted-foreground">Train #{trainData.trainNumber}</p>
                </div>
                <Badge
                  variant={trainData.delay === 0 ? "default" : trainData.delay > 0 ? "destructive" : "secondary"}
                  className="text-xs"
                >
                  {trainData.currentStatus}
                </Badge>
              </div>
            </div>

            {/* Current Status */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-muted/50 rounded-lg p-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <MapPin className="h-4 w-4" />
                  Current Station
                </div>
                <p className="font-medium">{trainData.currentStation}</p>
                {trainData.nextStation && (
                  <p className="text-xs text-muted-foreground mt-1">Next: {trainData.nextStation}</p>
                )}
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <Clock className="h-4 w-4" />
                  Expected Arrival
                </div>
                <p className="font-medium">{trainData.expectedArrival}</p>
                <p className="text-xs text-muted-foreground mt-1">Platform: {trainData.platform}</p>
              </div>
            </div>

            {/* Speed & Additional Info */}
            {trainData.speed && (
              <div className="flex items-center gap-2 text-sm bg-muted/30 rounded-lg p-3">
                <Gauge className="h-4 w-4 text-primary" />
                <span>Current Speed: {trainData.speed}</span>
              </div>
            )}

            {/* Route Progress */}
            {trainData.route && trainData.route.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Route Progress</h4>
                <div className="relative">
                  <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-border" />
                  <div className="space-y-3">
                    {trainData.route.map((stop, idx) => (
                      <div key={idx} className="flex items-center gap-3 relative">
                        <div
                          className={cn(
                            "w-4 h-4 rounded-full border-2 z-10 bg-background",
                            stop.arrived ? "bg-primary border-primary" : "border-muted-foreground"
                          )}
                        />
                        <div className="flex-1 flex items-center justify-between">
                          <span className={cn("text-sm", stop.arrived ? "font-medium" : "text-muted-foreground")}>
                            {stop.station}
                          </span>
                          <span className="text-xs text-muted-foreground">{stop.scheduled}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Source & Refresh */}
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
              <div className="flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {trainData.source}
              </div>
              <Button variant="ghost" size="sm" onClick={() => refetch()} className="h-7 text-xs">
                <RefreshCw className="h-3 w-3 mr-1" />
                Refresh
              </Button>
            </div>
          </div>
        )}

        {isError && (
          <div className="text-center text-destructive py-4">
            Failed to fetch train data. Please try again.
          </div>
        )}

        {!searchTrain && !trainData && (
          <div className="text-center text-muted-foreground py-8">
            <Train className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Enter a train number to track its live status</p>
            <p className="text-xs mt-1">Popular trains: 12301, 12951, 12259</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
