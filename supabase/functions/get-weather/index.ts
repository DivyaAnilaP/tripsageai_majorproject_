import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Weather conditions based on location and season (simulated but realistic for India)
const getWeatherData = (lat: number, lng: number, name: string) => {
  const month = new Date().getMonth();
  const isWinter = month >= 10 || month <= 2; // Nov-Feb
  const isMonsoon = month >= 6 && month <= 9; // Jun-Sep
  const isSummer = month >= 3 && month <= 5; // Mar-May
  
  // Regional temperature adjustments based on latitude
  const isHimalayan = lat > 28;
  const isCoastal = name.toLowerCase().includes('goa') || 
                    name.toLowerCase().includes('kerala') || 
                    name.toLowerCase().includes('puri') ||
                    name.toLowerCase().includes('vizag') ||
                    name.toLowerCase().includes('kochi');
  const isDesert = name.toLowerCase().includes('jaisalmer') || 
                   name.toLowerCase().includes('kutch') ||
                   name.toLowerCase().includes('jodhpur');
  
  let temp: number, condition: string, humidity: number, icon: string;
  
  if (isHimalayan) {
    if (isWinter) {
      temp = Math.floor(Math.random() * 10) - 5; // -5 to 5°C
      condition = "Snow";
      humidity = 70;
      icon = "❄️";
    } else if (isSummer) {
      temp = Math.floor(Math.random() * 10) + 15; // 15-25°C
      condition = "Pleasant";
      humidity = 50;
      icon = "🌤️";
    } else {
      temp = Math.floor(Math.random() * 8) + 10; // 10-18°C
      condition = "Cloudy";
      humidity = 80;
      icon = "🌧️";
    }
  } else if (isCoastal) {
    if (isWinter) {
      temp = Math.floor(Math.random() * 5) + 24; // 24-29°C
      condition = "Sunny";
      humidity = 65;
      icon = "☀️";
    } else if (isMonsoon) {
      temp = Math.floor(Math.random() * 5) + 26; // 26-31°C
      condition = "Rainy";
      humidity = 90;
      icon = "🌧️";
    } else {
      temp = Math.floor(Math.random() * 5) + 30; // 30-35°C
      condition = "Hot & Humid";
      humidity = 75;
      icon = "🌴";
    }
  } else if (isDesert) {
    if (isWinter) {
      temp = Math.floor(Math.random() * 10) + 15; // 15-25°C
      condition = "Clear";
      humidity = 20;
      icon = "☀️";
    } else if (isSummer) {
      temp = Math.floor(Math.random() * 8) + 40; // 40-48°C
      condition = "Extremely Hot";
      humidity = 10;
      icon = "🔥";
    } else {
      temp = Math.floor(Math.random() * 10) + 25; // 25-35°C
      condition = "Warm";
      humidity = 30;
      icon = "☀️";
    }
  } else {
    // Default for plains/central India
    if (isWinter) {
      temp = Math.floor(Math.random() * 10) + 15; // 15-25°C
      condition = "Pleasant";
      humidity = 50;
      icon = "🌤️";
    } else if (isMonsoon) {
      temp = Math.floor(Math.random() * 5) + 28; // 28-33°C
      condition = "Rainy";
      humidity = 85;
      icon = "🌧️";
    } else {
      temp = Math.floor(Math.random() * 8) + 35; // 35-43°C
      condition = "Hot";
      humidity = 40;
      icon = "☀️";
    }
  }
  
  return {
    temperature: temp,
    condition,
    humidity,
    icon,
    feelsLike: temp + Math.floor(Math.random() * 4) - 2,
    windSpeed: Math.floor(Math.random() * 20) + 5,
    visibility: isMonsoon ? "Low" : "Good",
    uvIndex: isSummer ? "Very High" : isWinter ? "Moderate" : "High",
  };
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { latitude, longitude, name } = await req.json();
    
    console.log(`Getting weather for ${name} at ${latitude}, ${longitude}`);
    
    const weather = getWeatherData(latitude || 20, longitude || 77, name || "India");
    
    return new Response(JSON.stringify(weather), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Weather Error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
