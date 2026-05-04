import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/* ================= IMAGE LANDMARK MAP (INDIA ONLY) ================= */
const landmarkMap: Record<string, string> = {
  "Agartala": "Ujjayanta Palace Agartala",
  "Agra": "Taj Mahal Agra sunrise",
  "Aizawl": "Aizawl city hills Mizoram",
  "Amritsar": "Golden Temple Amritsar reflection",
  "Bandhavgarh National Park": "Royal Bengal Tiger Bandhavgarh",
  "Bodh Gaya": "Mahabodhi Temple Bodh Gaya",
  "Cherrapunji": "Living Root Bridges Cherrapunji",
  "Chitrakote Falls": "Chitrakote Falls Bastar",
  "Coorg": "Coorg coffee plantations mist",
  "Darjeeling": "Darjeeling tea gardens toy train",
  "Deoghar": "Baidyanath Dham Deoghar",
  "Dharamshala": "Dharamshala Dalai Lama monastery",
  "Gangtok": "Kanchenjunga view Gangtok",
  "Gir National Park": "Asiatic Lion Gir National Park",
  "Hampi": "Stone Chariot Hampi",
  "Haridwar": "Ganga Aarti Har Ki Pauri",
  "Hyderabad": "Charminar Hyderabad night",
  "Jaipur": "Hawa Mahal Jaipur exterior",
  "Jaisalmer": "Jaisalmer Fort golden city",
  "Jodhpur": "Mehrangarh Fort Jodhpur",
  "Kaziranga National Park": "One horned Rhinoceros Kaziranga",
  "Kerala": "Kerala backwaters houseboat",
  "Khajuraho": "Khajuraho Temples carvings",
  "Kohima": "Kohima War Cemetery",
  "Konark": "Konark Sun Temple Odisha",
  "Ladakh": "Pangong Lake Ladakh",
  "Lonavala": "Lonavala Tiger Point",
  "Lucknow": "Bara Imambara Lucknow",
  "Madurai": "Meenakshi Temple Madurai gopuram",
  "Mahabalipuram": "Shore Temple Mahabalipuram",
  "Manali": "Solang Valley Manali snow",
  "Ooty": "Ooty Nilgiri hills toy train",
  "Pelling": "Kanchenjunga view Pelling",
  "Puri": "Jagannath Temple Puri",
  "Rajgir": "Rajgir Ropeway Vishwa Shanti Stupa",
  "Rann of Kutch": "Rann of Kutch white salt desert",
  "Rishikesh": "Lakshman Jhula Rishikesh",
  "Sanchi": "Sanchi Stupa Madhya Pradesh",
  "Shillong": "Umiam Lake Shillong",
  "Shimla": "Shimla Mall Road",
  "Sundarbans": "Sundarbans mangrove forest tiger",
  "Tawang": "Tawang Monastery Arunachal Pradesh",
  "Tirupati": "Tirumala Temple Tirupati",
  "Udaipur": "Lake Pichola City Palace Udaipur",
  "Varanasi": "Varanasi ghats Ganga aarti",
  "Mysuru": "Mysore Palace illuminated",
  "Goa": "Goa beach sunset",
  "Delhi": "India Gate New Delhi",
  "Mumbai": "Gateway of India Mumbai",
  "Kanyakumari": "Vivekananda Rock Kanyakumari",
  "Srinagar": "Dal Lake Srinagar shikaras",
  "Ajanta Ellora Caves": "Ajanta Ellora rock cut caves"
};

/* ================= CORS ================= */
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

/* ================= SERVER ================= */
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    /* ===== AUTH CHECK ===== */
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = claimsData.claims.sub as string;

    /* ===== RATE LIMIT: max 5 generations per user per day ===== */
    const serviceClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const { count, error: rlError } = await serviceClient
      .from("rate_limit_logs")
      .select("*", { count: "exact", head: true })
      .eq("identifier", userId)
      .eq("action", "generate_itinerary")
      .gte("created_at", oneDayAgo);

    if (!rlError && (count ?? 0) >= 5) {
      return new Response(
        JSON.stringify({ error: "Rate limit exceeded. Max 5 itinerary generations per day." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Log this generation for rate limiting
    await serviceClient.from("rate_limit_logs").insert({
      identifier: userId,
      action: "generate_itinerary",
    });

    const {
      destination,
      duration,
      travelStyle,
      budget,
      interests,
      startDate,
    } = await req.json();

    if (!destination || !duration) {
      return new Response(
        JSON.stringify({ error: "destination and duration are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    /* ===== ONLY IMAGE FIX (NEW) ===== */
    const imageQuery =
      landmarkMap[destination] ??
      `${destination} famous tourist landmark India`;

    /* ================= ORIGINAL PROMPT (UNCHANGED) ================= */
    const prompt = `You are an expert AI travel planner specializing in India tourism. Generate a COMPLETE, DETAILED ${duration}-day itinerary for ${destination}, India. Do NOT return empty arrays — every day MUST contain 4-6 real activities with real Indian place names, local food, and approximate costs in INR.

TRAVELER PROFILE:
- Travel Style: ${travelStyle || "balanced"}
- Total Budget: ₹${budget || 25000}
- Start Date: ${startDate}
- Interests: ${interests?.join(", ") || "cultural exploration, local cuisine, sightseeing"}

Return ONLY valid JSON in EXACTLY this shape (fill every field — no empty arrays):
{
  "days": [
    {
      "dayNumber": 1,
      "title": "Arrival & Old City Exploration",
      "description": "Short 1-2 sentence theme for the day",
      "activities": [
        {
          "time": "09:00",
          "title": "Visit <real landmark in ${destination}>",
          "description": "What the traveler will see/do (2-3 sentences)",
          "location": "Specific place, ${destination}",
          "category": "sightseeing|food|adventure|spiritual|shopping|transport",
          "duration_minutes": 120,
          "cost": 500
        }
      ]
    }
  ],
  "hotels": [
    {
      "name": "Real or representative hotel name in ${destination}",
      "category": "Budget|Mid-range|Luxury",
      "price_per_night": 2500,
      "rating": 4.2,
      "area": "Neighborhood in ${destination}",
      "highlights": ["WiFi", "Breakfast", "Near main attractions"],
      "booking_query": "${destination} hotels"
    }
  ],
  "transport": {
    "how_to_reach": "Best way to reach ${destination} (train/flight/road)",
    "local_transport": "Auto/cab/metro options inside ${destination}",
    "estimated_cost": 3000
  },
  "explanation": {
    "reasoning": "Why this itinerary fits the traveler's style & budget",
    "highlights": ["Top 3-5 must-do experiences"],
    "tips": ["Practical local tips, dress code, etiquette, scams to avoid"],
    "best_food": ["Must-try local dishes with restaurant suggestions"]
  }
}

RULES:
- Generate exactly ${duration} day objects, dayNumber from 1 to ${duration}.
- Every day must have 4-6 activities. NEVER leave activities empty.
- Use real Indian place names known for ${destination}. If destination is small/lesser-known, include nearby attractions within 50km.
- Include at least 4 hotel suggestions across budget tiers.
- All costs in INR (numeric, no currency symbol).
- Return JSON only, no markdown, no commentary.`;

    /* ================= AI CALL with retry & validation ================= */
    const callAI = async (modelName: string, extraInstr = "") => {
      const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
        },
        body: JSON.stringify({
          model: modelName,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You are an expert India travel planner. ALWAYS return a fully populated JSON itinerary — never empty arrays. Cover every Indian destination including remote ones; use nearby attractions when needed. Be factually accurate with Indian place names.",
            },
            { role: "user", content: prompt + (extraInstr ? `\n\nIMPORTANT: ${extraInstr}` : "") },
          ],
          temperature: 0.7,
          max_tokens: 8000,
        }),
      });
      const d = await resp.json();
      return d.choices?.[0]?.message?.content || "{}";
    };

    const tryParse = (raw: string): any => {
      const m = raw.match(/\{[\s\S]*\}/);
      if (!m) return null;
      try { return JSON.parse(m[0]); } catch { return null; }
    };

    const isValid = (it: any): boolean => {
      if (!it || !Array.isArray(it.days) || it.days.length === 0) return false;
      // Every day must have at least 3 activities with title + location
      for (const day of it.days) {
        const acts = day?.activities;
        if (!Array.isArray(acts) || acts.length < 3) return false;
        const bad = acts.some((a: any) =>
          !a || typeof a.title !== "string" || a.title.trim().length < 3
        );
        if (bad) return false;
      }
      return true;
    };

    let itinerary: any = null;
    let raw = await callAI("google/gemini-3-flash-preview");
    itinerary = tryParse(raw);

    if (!isValid(itinerary)) {
      // Retry once with stronger model + reinforced instruction
      raw = await callAI(
        "google/gemini-2.5-pro",
        "Previous attempt returned empty/incomplete data. Generate ALL days, each with 4-6 real activities at real places. Do not return placeholder text."
      );
      const retry = tryParse(raw);
      if (isValid(retry)) itinerary = retry;
    }

    if (!isValid(itinerary)) {
      return new Response(
        JSON.stringify({ error: "AI failed to generate a complete itinerary. Please try again." }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Sanity-fill optional sections
    if (!itinerary.hotels || !Array.isArray(itinerary.hotels)) itinerary.hotels = [];
    if (!itinerary.transport) itinerary.transport = {};
    if (!itinerary.explanation) itinerary.explanation = {};

    /* ===== RESPONSE: ONLY ADD imageQuery ===== */
    return new Response(
      JSON.stringify({ ...itinerary, imageQuery }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error?.message || "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
