import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { trainNumber, date } = await req.json();
    
    console.log(`Tracking train: ${trainNumber} on date: ${date}`);

    const rapidApiKey = Deno.env.get("RAPIDAPI_KEY");
    
    if (!rapidApiKey) {
      throw new Error("RAPIDAPI_KEY not configured");
    }

    // IRCTC Train Status API via RapidAPI
    const response = await fetch(
      `https://irctc1.p.rapidapi.com/api/v1/liveTrainStatus?trainNo=${trainNumber}&startDay=0`,
      {
        method: "GET",
        headers: {
          "x-rapidapi-key": rapidApiKey,
          "x-rapidapi-host": "irctc1.p.rapidapi.com",
        },
      }
    );

    if (!response.ok) {
      // Return simulated data if API fails (for demo purposes)
      console.log("RapidAPI request failed, returning simulated data");
      const simulatedData = generateSimulatedTrainData(trainNumber);
      return new Response(JSON.stringify(simulatedData), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    
    // Transform the API response
    const trackingData = {
      trainNumber: trainNumber,
      trainName: data.data?.train_name || `Train ${trainNumber}`,
      currentStation: data.data?.current_station_name || "En Route",
      currentStatus: data.data?.running_status || "On Time",
      delay: data.data?.delay || 0,
      lastUpdated: new Date().toISOString(),
      expectedArrival: data.data?.eta || "Check schedule",
      route: data.data?.route || [],
      platform: data.data?.platform_number || "TBD",
      coachPosition: data.data?.coach_position || null,
      source: "IRCTC RapidAPI",
    };

    return new Response(JSON.stringify(trackingData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error tracking train:", error);
    
    // Return simulated data on error
    const { trainNumber } = await req.clone().json().catch(() => ({ trainNumber: "12301" }));
    const simulatedData = generateSimulatedTrainData(trainNumber);
    
    return new Response(JSON.stringify(simulatedData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function generateSimulatedTrainData(trainNumber: string) {
  const trains: Record<string, { name: string; route: string[] }> = {
    "12301": { name: "Howrah Rajdhani Express", route: ["New Delhi", "Kanpur", "Allahabad", "Mughal Sarai", "Dhanbad", "Howrah"] },
    "12302": { name: "New Delhi Rajdhani Express", route: ["Howrah", "Dhanbad", "Mughal Sarai", "Allahabad", "Kanpur", "New Delhi"] },
    "12951": { name: "Mumbai Rajdhani Express", route: ["New Delhi", "Kota", "Vadodara", "Surat", "Mumbai Central"] },
    "12952": { name: "New Delhi Rajdhani Express", route: ["Mumbai Central", "Surat", "Vadodara", "Kota", "New Delhi"] },
    "12259": { name: "Sealdah Duronto Express", route: ["New Delhi", "Howrah", "Sealdah"] },
  };

  const trainInfo = trains[trainNumber] || { 
    name: `Express ${trainNumber}`, 
    route: ["Origin", "Station 1", "Station 2", "Destination"] 
  };

  const delays = [0, 5, 10, 15, 20, 30, -5];
  const delay = delays[Math.floor(Math.random() * delays.length)];
  const currentStationIndex = Math.floor(Math.random() * (trainInfo.route.length - 1));

  return {
    trainNumber,
    trainName: trainInfo.name,
    currentStation: trainInfo.route[currentStationIndex],
    nextStation: trainInfo.route[currentStationIndex + 1] || "Final Destination",
    currentStatus: delay === 0 ? "On Time" : delay > 0 ? `Delayed by ${delay} min` : `Running ${Math.abs(delay)} min early`,
    delay,
    lastUpdated: new Date().toISOString(),
    expectedArrival: new Date(Date.now() + (2 + Math.random() * 4) * 3600000).toLocaleTimeString("en-IN"),
    route: trainInfo.route.map((station, idx) => ({
      station,
      arrived: idx <= currentStationIndex,
      scheduled: new Date(Date.now() + idx * 3600000).toLocaleTimeString("en-IN"),
    })),
    platform: Math.floor(Math.random() * 10) + 1,
    speed: Math.floor(80 + Math.random() * 40) + " km/h",
    source: "Simulated Data (Demo)",
  };
}
