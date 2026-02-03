import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface LocationState {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number | null;
  heading: number | null;
  speed: number | null;
  timestamp: number;
}

interface UseLocationTrackingOptions {
  memberId?: string;
  groupId?: string;
  enableHighAccuracy?: boolean;
  updateInterval?: number; // milliseconds
  batteryOptimized?: boolean;
}

export function useLocationTracking(options: UseLocationTrackingOptions = {}) {
  const { user } = useAuth();
  const [location, setLocation] = useState<LocationState | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState<PermissionState | null>(null);
  
  const watchIdRef = useRef<number | null>(null);
  const lastUpdateRef = useRef<number>(0);
  
  const {
    memberId,
    groupId,
    enableHighAccuracy = true,
    updateInterval = 10000, // 10 seconds default
    batteryOptimized = false,
  } = options;

  // Check permission state
  useEffect(() => {
    if ("permissions" in navigator) {
      navigator.permissions.query({ name: "geolocation" }).then((result) => {
        setPermissionState(result.state);
        result.onchange = () => setPermissionState(result.state);
      });
    }
  }, []);

  // Sync location to database
  const syncLocationToDatabase = useCallback(async (loc: LocationState) => {
    if (!memberId || !user) return;

    try {
      const batteryLevel = await getBatteryLevel();
      
      await supabase.from("location_updates").insert({
        member_id: memberId,
        latitude: loc.latitude,
        longitude: loc.longitude,
        accuracy: loc.accuracy,
        altitude: loc.altitude,
        heading: loc.heading,
        speed: loc.speed,
        battery_level: batteryLevel,
      });
    } catch (err) {
      console.error("Failed to sync location:", err);
    }
  }, [memberId, user]);

  // Handle position update
  const handlePositionUpdate = useCallback((position: GeolocationPosition) => {
    const now = Date.now();
    
    // Throttle updates based on interval
    if (now - lastUpdateRef.current < updateInterval) {
      return;
    }
    lastUpdateRef.current = now;

    const newLocation: LocationState = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      altitude: position.coords.altitude,
      heading: position.coords.heading,
      speed: position.coords.speed,
      timestamp: position.timestamp,
    };

    setLocation(newLocation);
    setError(null);

    // Sync to database if configured
    if (memberId && groupId) {
      syncLocationToDatabase(newLocation);
    }
  }, [updateInterval, memberId, groupId, syncLocationToDatabase]);

  // Handle position error
  const handlePositionError = useCallback((error: GeolocationPositionError) => {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        setError("Location permission denied. Please enable location access in your browser settings.");
        break;
      case error.POSITION_UNAVAILABLE:
        setError("Location information is unavailable. Please check your device's location services.");
        break;
      case error.TIMEOUT:
        setError("Location request timed out. Please try again.");
        break;
      default:
        setError("An unknown error occurred while getting location.");
    }
    setIsTracking(false);
  }, []);

  // Start tracking
  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      return;
    }

    setIsTracking(true);
    setError(null);

    const geoOptions: PositionOptions = {
      enableHighAccuracy: batteryOptimized ? false : enableHighAccuracy,
      timeout: 15000,
      maximumAge: batteryOptimized ? 60000 : 30000,
    };

    // Get initial position
    navigator.geolocation.getCurrentPosition(
      handlePositionUpdate,
      handlePositionError,
      geoOptions
    );

    // Start watching position
    watchIdRef.current = navigator.geolocation.watchPosition(
      handlePositionUpdate,
      handlePositionError,
      geoOptions
    );
  }, [enableHighAccuracy, batteryOptimized, handlePositionUpdate, handlePositionError]);

  // Stop tracking
  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsTracking(false);
  }, []);

  // Get current position once
  const getCurrentPosition = useCallback((): Promise<LocationState> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation not supported"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc: LocationState = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            altitude: position.coords.altitude,
            heading: position.coords.heading,
            speed: position.coords.speed,
            timestamp: position.timestamp,
          };
          setLocation(loc);
          resolve(loc);
        },
        (error) => {
          handlePositionError(error);
          reject(error);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    });
  }, [handlePositionError]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  return {
    location,
    isTracking,
    error,
    permissionState,
    startTracking,
    stopTracking,
    getCurrentPosition,
  };
}

// Helper to get battery level
async function getBatteryLevel(): Promise<number | null> {
  try {
    if ("getBattery" in navigator) {
      const battery = await (navigator as any).getBattery();
      return Math.round(battery.level * 100);
    }
  } catch {
    // Battery API not supported
  }
  return null;
}
