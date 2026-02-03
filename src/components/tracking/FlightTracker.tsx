import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plane, MapPin, Clock, RefreshCw, ArrowRight, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface FlightData {
  flightNumber: string;
  airline: string;
  aircraft: string;
  departure: {
    airport: string;
    code: string;
    scheduled: string;
    actual: string | null;
    terminal: string;
    gate: string;
  };
  arrival: {
    airport: string;
    code: string;
    scheduled: string;
    estimated: string | null;
    terminal: string;
    gate: string;
    baggage: string;
  };
  status: string;
  altitude?: string;
  speed?: string;
  lastUpdated: string;
  source: string;
}

export function FlightTracker() {
  const [flightNumber, setFlightNumber] = useState("");
  const [searchFlight, setSearchFlight] = useState("");

  const { data: flightData, isLoading, refetch, isError } = useQuery({
    queryKey: ["flight-tracking", searchFlight],
    queryFn: async () => {
      if (!searchFlight) return null;
      const { data, error } = await supabase.functions.invoke("track-flight", {
        body: { flightNumber: searchFlight, date: new Date().toISOString().split("T")[0] },
      });
      if (error) throw error;
      return data as FlightData;
    },
    enabled: !!searchFlight,
    refetchInterval: 60000,
  });

  const handleSearch = () => {
    if (flightNumber.trim()) {
      setSearchFlight(flightNumber.trim().toUpperCase());
    }
  };

  const getStatusColor = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes("on time") || s.includes("landed")) return "default";
    if (s.includes("delay")) return "destructive";
    if (s.includes("boarding") || s.includes("air")) return "secondary";
    return "outline";
  };

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          <Plane className="h-5 w-5 text-primary" />
          Live Flight Tracking
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder="Enter flight number (e.g., 6E123)"
            value={flightNumber}
            onChange={(e) => setFlightNumber(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="flex-1"
          />
          <Button onClick={handleSearch} disabled={isLoading}>
            {isLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : "Track"}
          </Button>
        </div>

        {flightData && (
          <div className="space-y-4 animate-fade-in">
            {/* Flight Header */}
            <div className="bg-gradient-to-r from-primary/10 to-secondary/10 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-lg">{flightData.flightNumber}</h3>
                  <p className="text-sm text-muted-foreground">{flightData.airline} • {flightData.aircraft}</p>
                </div>
                <Badge variant={getStatusColor(flightData.status)} className="text-xs">
                  {flightData.status}
                </Badge>
              </div>
            </div>

            {/* Route Display */}
            <div className="flex items-center gap-4">
              <div className="flex-1 text-center">
                <div className="text-2xl font-bold text-primary">{flightData.departure.code}</div>
                <p className="text-xs text-muted-foreground truncate">{flightData.departure.airport}</p>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <div className="h-px w-8 bg-border" />
                <Plane className="h-5 w-5 rotate-90" />
                <div className="h-px w-8 bg-border" />
              </div>
              <div className="flex-1 text-center">
                <div className="text-2xl font-bold text-primary">{flightData.arrival.code}</div>
                <p className="text-xs text-muted-foreground truncate">{flightData.arrival.airport}</p>
              </div>
            </div>

            {/* Departure & Arrival Details */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-primary">
                  <MapPin className="h-4 w-4" />
                  Departure
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Scheduled</span>
                    <span>{flightData.departure.scheduled}</span>
                  </div>
                  {flightData.departure.actual && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Actual</span>
                      <span className="text-destructive">{flightData.departure.actual}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Terminal</span>
                    <span>{flightData.departure.terminal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Gate</span>
                    <span>{flightData.departure.gate}</span>
                  </div>
                </div>
              </div>

              <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-primary">
                  <MapPin className="h-4 w-4" />
                  Arrival
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Scheduled</span>
                    <span>{flightData.arrival.scheduled}</span>
                  </div>
                  {flightData.arrival.estimated && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Estimated</span>
                      <span className="text-destructive">{flightData.arrival.estimated}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Terminal</span>
                    <span>{flightData.arrival.terminal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Baggage</span>
                    <span>Belt {flightData.arrival.baggage}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* In-Air Stats */}
            {flightData.altitude && flightData.speed && (
              <div className="flex gap-4">
                <div className="flex-1 bg-muted/30 rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground">Altitude</p>
                  <p className="font-semibold">{flightData.altitude}</p>
                </div>
                <div className="flex-1 bg-muted/30 rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground">Speed</p>
                  <p className="font-semibold">{flightData.speed}</p>
                </div>
              </div>
            )}

            {/* Source & Refresh */}
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
              <div className="flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {flightData.source}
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
            Failed to fetch flight data. Please try again.
          </div>
        )}

        {!searchFlight && !flightData && (
          <div className="text-center text-muted-foreground py-8">
            <Plane className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Enter a flight number to track its live status</p>
            <p className="text-xs mt-1">Examples: 6E123, AI302, UK945, SG8169</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
