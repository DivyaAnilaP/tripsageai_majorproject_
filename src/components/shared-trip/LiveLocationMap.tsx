import { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  MapPin,
  Navigation,
  Battery,
  Loader2,
  Radio,
  Users,
  RefreshCw,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

interface MemberLocation {
  id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  speed: number | null;
  heading: number | null;
  battery_level: number | null;
  is_sharing: boolean;
  updated_at: string;
  participant_name: string | null;
  family_name: string | null;
}

interface LiveLocationMapProps {
  sharedGroupId: string;
}

export function LiveLocationMap({ sharedGroupId }: LiveLocationMapProps) {
  const { user } = useAuth();
  const [locations, setLocations] = useState<MemberLocation[]>([]);
  const [isSharing, setIsSharing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [myLocation, setMyLocation] = useState<{ lat: number; lng: number } | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const updateIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch all participant locations
  const fetchLocations = useCallback(async () => {
    try {
      const { data: locData, error } = await supabase
        .from("shared_group_locations")
        .select("*")
        .eq("shared_group_id", sharedGroupId);

      if (error) throw error;

      // Enrich with participant names
      const { data: participants } = await supabase
        .from("shared_trip_participants")
        .select("representative_user_id, representative_name, user_groups(name)")
        .eq("shared_group_id", sharedGroupId)
        .eq("is_active", true);

      const participantMap = new Map(
        (participants || []).map((p) => [
          p.representative_user_id,
          {
            name: p.representative_name,
            family: (p.user_groups as any)?.name,
          },
        ])
      );

      const enriched: MemberLocation[] = (locData || []).map((loc) => ({
        ...loc,
        participant_name: participantMap.get(loc.user_id)?.name || "Unknown",
        family_name: participantMap.get(loc.user_id)?.family || null,
      }));

      setLocations(enriched);

      // Check if current user is sharing
      const myLoc = enriched.find((l) => l.user_id === user?.id);
      if (myLoc) {
        setIsSharing(myLoc.is_sharing);
      }
    } catch (err) {
      console.error("Error fetching locations:", err);
    } finally {
      setIsLoading(false);
    }
  }, [sharedGroupId, user?.id]);

  // Subscribe to realtime location updates
  useEffect(() => {
    fetchLocations();

    const channel = supabase
      .channel(`locations-${sharedGroupId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "shared_group_locations",
          filter: `shared_group_id=eq.${sharedGroupId}`,
        },
        () => {
          fetchLocations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sharedGroupId, fetchLocations]);

  // Sync location to database
  const syncLocation = useCallback(
    async (position: GeolocationPosition) => {
      if (!user) return;

      const loc = {
        shared_group_id: sharedGroupId,
        user_id: user.id,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        speed: position.coords.speed,
        heading: position.coords.heading,
        altitude: position.coords.altitude,
        battery_level: await getBatteryLevel(),
        is_sharing: true,
        updated_at: new Date().toISOString(),
      };

      setMyLocation({ lat: loc.latitude, lng: loc.longitude });

      const { error } = await supabase
        .from("shared_group_locations")
        .upsert(loc, { onConflict: "shared_group_id,user_id" });

      if (error) {
        console.error("Failed to sync location:", error);
      }
    },
    [user, sharedGroupId]
  );

  // Start sharing location
  const startSharing = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }

    setIsSharing(true);

    // Get initial position
    navigator.geolocation.getCurrentPosition(syncLocation, (err) => {
      console.error("Geolocation error:", err);
      toast.error("Could not get your location. Please enable location access.");
      setIsSharing(false);
    }, { enableHighAccuracy: true, timeout: 15000 });

    // Watch position changes
    watchIdRef.current = navigator.geolocation.watchPosition(
      syncLocation,
      (err) => console.error("Watch error:", err),
      { enableHighAccuracy: true, maximumAge: 30000 }
    );

    toast.success("Location sharing started");
  }, [syncLocation]);

  // Stop sharing location
  const stopSharing = useCallback(async () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    if (updateIntervalRef.current) {
      clearInterval(updateIntervalRef.current);
      updateIntervalRef.current = null;
    }

    setIsSharing(false);

    // Update DB
    if (user) {
      await supabase
        .from("shared_group_locations")
        .update({ is_sharing: false })
        .eq("shared_group_id", sharedGroupId)
        .eq("user_id", user.id);
    }

    toast.success("Location sharing stopped");
  }, [user, sharedGroupId]);

  // Toggle sharing
  const handleToggle = (enabled: boolean) => {
    if (enabled) startSharing();
    else stopSharing();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (updateIntervalRef.current) {
        clearInterval(updateIntervalRef.current);
      }
    };
  }, []);

  const activeLocations = locations.filter((l) => l.is_sharing);

  const getBatteryIcon = (level: number | null) => {
    if (level === null) return null;
    if (level > 50) return "🔋";
    if (level > 20) return "🪫";
    return "🔴";
  };

  const getSpeedDisplay = (speed: number | null) => {
    if (!speed || speed < 0.5) return "Stationary";
    return `${Math.round(speed * 3.6)} km/h`;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Radio className="h-5 w-5 text-primary" />
            Live Locations
          </CardTitle>
          <div className="flex items-center gap-2">
            <Label htmlFor="share-toggle" className="text-sm text-muted-foreground">
              {isSharing ? "Sharing" : "Share my location"}
            </Label>
            <Switch
              id="share-toggle"
              checked={isSharing}
              onCheckedChange={handleToggle}
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4">
        {/* My location status */}
        {isSharing && myLocation && (
          <div className="mb-4 p-3 rounded-lg bg-primary/10 border border-primary/20">
            <div className="flex items-center gap-2 text-sm">
              <Navigation className="h-4 w-4 text-primary animate-pulse" />
              <span className="font-medium">You are sharing your location</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              📍 {myLocation.lat.toFixed(4)}, {myLocation.lng.toFixed(4)}
            </p>
          </div>
        )}

        {/* Member locations */}
        <div className="space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              {activeLocations.length} {activeLocations.length === 1 ? "person" : "people"} sharing
            </h4>
            <Button variant="ghost" size="sm" onClick={fetchLocations}>
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>

          {activeLocations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <MapPin className="h-10 w-10 mx-auto mb-2 opacity-20" />
              <p className="text-sm">No one is sharing their location yet</p>
              <p className="text-xs mt-1">Toggle the switch above to start sharing</p>
            </div>
          ) : (
            <div className="space-y-2">
              {activeLocations.map((loc) => {
                const isMe = loc.user_id === user?.id;
                return (
                  <div
                    key={loc.id}
                    className={`p-3 rounded-lg border transition-all ${
                      isMe
                        ? "bg-primary/5 border-primary/30"
                        : "bg-muted/50 border-border"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className={`h-8 w-8 rounded-full flex items-center justify-center ${
                            isMe ? "bg-primary text-primary-foreground" : "bg-muted"
                          }`}
                        >
                          <MapPin className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">
                            {isMe ? "You" : loc.participant_name}
                            {isMe && (
                              <Badge variant="secondary" className="ml-2 text-xs">
                                Me
                              </Badge>
                            )}
                          </p>
                          {loc.family_name && (
                            <p className="text-xs text-muted-foreground">
                              {loc.family_name}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-right text-xs text-muted-foreground">
                        <p>{formatDistanceToNow(new Date(loc.updated_at), { addSuffix: true })}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        📍 {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                      </span>
                      <span>{getSpeedDisplay(loc.speed)}</span>
                      {loc.battery_level !== null && (
                        <span className="flex items-center gap-1">
                          {getBatteryIcon(loc.battery_level)} {loc.battery_level}%
                        </span>
                      )}
                      {loc.accuracy && (
                        <span>±{Math.round(loc.accuracy)}m</span>
                      )}
                    </div>

                    {/* Open in maps link */}
                    <a
                      href={`https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-2"
                    >
                      <Navigation className="h-3 w-3" />
                      Open in Google Maps
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// Helper
async function getBatteryLevel(): Promise<number | null> {
  try {
    if ("getBattery" in navigator) {
      const battery = await (navigator as any).getBattery();
      return Math.round(battery.level * 100);
    }
  } catch {
    // Not supported
  }
  return null;
}
