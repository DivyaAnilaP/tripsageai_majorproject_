import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const { text, sourceLanguage, audioBase64, mimeType } = body || {};

    const langName: Record<string, string> = {
      hi: "Hindi",
      te: "Telugu",
      ta: "Tamil",
      kn: "Kannada",
      ml: "Malayalam",
      en: "English",
    };
    const src = langName[sourceLanguage as string] || "the source language";

    // Build messages — supports audio (preferred, much more accurate for Indian languages)
    // or text fallback (from Web Speech API).
    let userContent: any;
    if (audioBase64) {
      userContent = [
        {
          type: "text",
          text: `This audio is a user speaking in ${src} for a travel planning app in India. 
1) Transcribe what they said in ${src}.
2) Then translate to clear natural English suitable for a travel itinerary description.
Preserve Indian place names exactly (Hyderabad, Tirupati, Varanasi, Manali, etc.).
Return ONLY a JSON object: {"transcript": "<original ${src} text>", "translated": "<english translation>"}. No markdown, no commentary.`,
        },
        {
          type: "input_audio",
          input_audio: { data: audioBase64, format: (mimeType?.includes("wav") ? "wav" : "webm") },
        },
      ];
    } else if (text && typeof text === "string") {
      userContent = `You are a translator for a travel planning app in India. The user spoke in ${src} and a speech recognizer produced this (possibly noisy) transcript. Translate the meaning to clear natural English suitable for a travel itinerary form. Preserve Indian place names exactly. If the transcript is unintelligible, return it as-is. Return ONLY the English text, no quotes, no commentary.\n\nTranscript: ${text}`;
    } else {
      return new Response(JSON.stringify({ error: "text or audioBase64 required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You transcribe and translate Indian-language audio to English for a travel app. Be accurate with place names." },
          { role: "user", content: userContent },
        ],
        temperature: 0.1,
      }),
    });

    if (!resp.ok) {
      const t = await resp.text();
      return new Response(JSON.stringify({ error: `AI failed: ${t}` }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await resp.json();
    const raw = (data.choices?.[0]?.message?.content || "").trim();

    let translated = raw;
    let transcript = text || "";
    if (audioBase64) {
      // Try to parse JSON {transcript, translated}
      const cleaned = raw.replace(/```json|```/g, "").trim();
      try {
        const parsed = JSON.parse(cleaned);
        translated = (parsed.translated || "").trim();
        transcript = (parsed.transcript || "").trim();
      } catch {
        translated = cleaned;
      }
    }

    return new Response(
      JSON.stringify({ translated, transcript, original: text || transcript, sourceLanguage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});