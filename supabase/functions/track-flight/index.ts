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
    const { flightNumber, date } = await req.json();
    
    console.log(`Tracking flight: ${flightNumber} on date: ${date}`);

    const rapidApiKey = Deno.env.get("RAPIDAPI_KEY");
    
    if (!rapidApiKey) {
      throw new Error("RAPIDAPI_KEY not configured");
    }

    // Flight Status API via RapidAPI (AeroDataBox)
    const response = await fetch(
      `https://aerodatabox.p.rapidapi.com/flights/number/${flightNumber}/${date}`,
      {
        method: "GET",
        headers: {
          "x-rapidapi-key": rapidApiKey,
          "x-rapidapi-host": "aerodatabox.p.rapidapi.com",
        },
      }
    );

    if (!response.ok) {
      console.log("RapidAPI request failed, returning simulated data");
      const simulatedData = generateSimulatedFlightData(flightNumber);
      return new Response(JSON.stringify(simulatedData), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const flight = Array.isArray(data) ? data[0] : data;

    const trackingData = {
      flightNumber: flightNumber,
      airline: flight?.airline?.name || extractAirline(flightNumber),
      aircraft: flight?.aircraft?.model || "Boeing 737",
      departure: {
        airport: flight?.departure?.airport?.name || "Origin Airport",
        code: flight?.departure?.airport?.iata || "DEP",
        scheduled: flight?.departure?.scheduledTime?.local || "Check schedule",
        actual: flight?.departure?.actualTime?.local || null,
        terminal: flight?.departure?.terminal || "1",
        gate: flight?.departure?.gate || "TBD",
      },
      arrival: {
        airport: flight?.arrival?.airport?.name || "Destination Airport",
        code: flight?.arrival?.airport?.iata || "ARR",
        scheduled: flight?.arrival?.scheduledTime?.local || "Check schedule",
        estimated: flight?.arrival?.estimatedTime?.local || null,
        terminal: flight?.arrival?.terminal || "2",
        gate: flight?.arrival?.gate || "TBD",
        baggage: flight?.arrival?.baggageBelt || "TBD",
      },
      status: flight?.status || "Scheduled",
      lastUpdated: new Date().toISOString(),
      source: "AeroDataBox RapidAPI",
    };

    return new Response(JSON.stringify(trackingData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error tracking flight:", error);
    
    const { flightNumber } = await req.clone().json().catch(() => ({ flightNumber: "6E123" }));
    const simulatedData = generateSimulatedFlightData(flightNumber);
    
    return new Response(JSON.stringify(simulatedData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function extractAirline(flightNumber: string): string {
  const prefix = flightNumber.slice(0, 2).toUpperCase();
  const airlines: Record<string, string> = {
    "6E": "IndiGo",
    "AI": "Air India",
    "SG": "SpiceJet",
    "UK": "Vistara",
    "G8": "Go First",
    "I5": "AirAsia India",
    "QP": "Akasa Air",
  };
  return airlines[prefix] || "Airline";
}

function generateSimulatedFlightData(flightNumber: string) {
  const airline = extractAirline(flightNumber);
  
  const routes: Record<string, { from: string; fromCode: string; to: string; toCode: string }> = {
    "6E": { from: "Indira Gandhi International Airport", fromCode: "DEL", to: "Chhatrapati Shivaji Maharaj International Airport", toCode: "BOM" },
    "AI": { from: "Chhatrapati Shivaji Maharaj International Airport", fromCode: "BOM", to: "Kempegowda International Airport", toCode: "BLR" },
    "SG": { from: "Kempegowda International Airport", fromCode: "BLR", to: "Netaji Subhas Chandra Bose International Airport", toCode: "CCU" },
    "UK": { from: "Indira Gandhi International Airport", fromCode: "DEL", to: "Rajiv Gandhi International Airport", toCode: "HYD" },
  };

  const prefix = flightNumber.slice(0, 2).toUpperCase();
  const route = routes[prefix] || { from: "Origin Airport", fromCode: "DEP", to: "Destination Airport", toCode: "ARR" };

  const statuses = ["On Time", "Delayed", "Boarding", "In Air", "Landed", "Scheduled"];
  const status = statuses[Math.floor(Math.random() * statuses.length)];

  const departureTime = new Date(Date.now() + Math.random() * 7200000);
  const arrivalTime = new Date(departureTime.getTime() + (1.5 + Math.random() * 2) * 3600000);

  return {
    flightNumber,
    airline,
    aircraft: ["Boeing 737-800", "Airbus A320neo", "ATR 72-600", "Airbus A321neo"][Math.floor(Math.random() * 4)],
    departure: {
      airport: route.from,
      code: route.fromCode,
      scheduled: departureTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      actual: status === "Delayed" ? new Date(departureTime.getTime() + 30 * 60000).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : null,
      terminal: String(Math.floor(Math.random() * 3) + 1),
      gate: `${String.fromCharCode(65 + Math.floor(Math.random() * 6))}${Math.floor(Math.random() * 20) + 1}`,
    },
    arrival: {
      airport: route.to,
      code: route.toCode,
      scheduled: arrivalTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      estimated: status === "Delayed" ? new Date(arrivalTime.getTime() + 30 * 60000).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : null,
      terminal: String(Math.floor(Math.random() * 3) + 1),
      gate: "TBD",
      baggage: String(Math.floor(Math.random() * 10) + 1),
    },
    status,
    altitude: status === "In Air" ? `${Math.floor(30000 + Math.random() * 10000)} ft` : null,
    speed: status === "In Air" ? `${Math.floor(800 + Math.random() * 100)} km/h` : null,
    lastUpdated: new Date().toISOString(),
    source: "Simulated Data (Demo)",
  };
}
