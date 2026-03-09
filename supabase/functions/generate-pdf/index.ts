import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { itineraryId } = await req.json();

    if (!itineraryId) {
      throw new Error("Itinerary ID is required");
    }

    // --- Authentication & Authorization ---
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify the user's JWT
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired authentication" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use service role but verify ownership/public status
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log(`Generating PDF for itinerary ${itineraryId} by user ${user.id}`);

    const { data: itinerary, error: itineraryError } = await supabase
      .from("itineraries")
      .select("*, itinerary_days(*, activities(*))")
      .eq("id", itineraryId)
      .or(`user_id.eq.${user.id},is_public.eq.true`)
      .single();

    if (itineraryError || !itinerary) {
      return new Response(
        JSON.stringify({ error: "Itinerary not found or access denied" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiExplanation = itinerary.ai_explanation as any;

    // Generate beautiful HTML document for PDF
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${itinerary.title} - TripSage Itinerary</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
    
    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    body {
      font-family: 'Inter', sans-serif;
      line-height: 1.6;
      color: #1a1a1a;
      background: #ffffff;
      padding: 40px;
      max-width: 800px;
      margin: 0 auto;
    }
    
    .header {
      background: linear-gradient(135deg, #E85D04, #DC2F02);
      color: white;
      padding: 40px;
      border-radius: 16px;
      margin-bottom: 32px;
    }
    
    .header h1 {
      font-size: 32px;
      font-weight: 700;
      margin-bottom: 16px;
    }
    
    .header-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 20px;
      font-size: 14px;
      opacity: 0.95;
    }
    
    .header-meta span {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    
    .section {
      background: #f8f9fa;
      padding: 24px;
      border-radius: 12px;
      margin-bottom: 24px;
      border: 1px solid #e9ecef;
    }
    
    .section-title {
      font-size: 20px;
      font-weight: 600;
      margin-bottom: 16px;
      color: #E85D04;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .day-card {
      background: white;
      padding: 24px;
      border-radius: 12px;
      margin-bottom: 20px;
      border: 1px solid #e9ecef;
      box-shadow: 0 2px 8px rgba(0,0,0,0.04);
    }
    
    .day-header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 2px solid #E85D04;
    }
    
    .day-number {
      background: linear-gradient(135deg, #E85D04, #DC2F02);
      color: white;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
    }
    
    .day-title {
      font-size: 18px;
      font-weight: 600;
    }
    
    .day-date {
      color: #666;
      font-size: 14px;
    }
    
    .activity {
      padding: 16px;
      background: #f8f9fa;
      border-radius: 8px;
      margin-bottom: 12px;
      border-left: 4px solid #E85D04;
    }
    
    .activity-title {
      font-weight: 600;
      margin-bottom: 4px;
    }
    
    .activity-meta {
      display: flex;
      gap: 16px;
      font-size: 13px;
      color: #666;
      margin-top: 8px;
    }
    
    .activity-location {
      color: #888;
      font-size: 13px;
    }
    
    .highlights {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 12px;
    }
    
    .highlight-tag {
      background: #E85D04;
      color: white;
      padding: 6px 12px;
      border-radius: 20px;
      font-size: 13px;
    }
    
    .tips-list {
      list-style: none;
      padding: 0;
    }
    
    .tips-list li {
      padding: 10px 0;
      border-bottom: 1px solid #e9ecef;
      padding-left: 24px;
      position: relative;
    }
    
    .tips-list li:before {
      content: "💡";
      position: absolute;
      left: 0;
    }
    
    .tips-list li:last-child {
      border-bottom: none;
    }
    
    .footer {
      text-align: center;
      padding: 32px;
      color: #888;
      font-size: 14px;
    }
    
    .footer strong {
      color: #E85D04;
    }
    
    .budget-summary {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      margin-top: 16px;
    }
    
    .budget-item {
      text-align: center;
      padding: 16px;
      background: white;
      border-radius: 8px;
      border: 1px solid #e9ecef;
    }
    
    .budget-item .amount {
      font-size: 24px;
      font-weight: 700;
      color: #E85D04;
    }
    
    .budget-item .label {
      font-size: 13px;
      color: #666;
    }

    @media print {
      body { padding: 20px; }
      .day-card { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>✈️ ${itinerary.title}</h1>
    <div class="header-meta">
      ${itinerary.destination_name ? `<span>📍 ${itinerary.destination_name}</span>` : ''}
      ${itinerary.duration_days ? `<span>📅 ${itinerary.duration_days} Days</span>` : ''}
      ${itinerary.budget ? `<span>💰 ₹${itinerary.budget.toLocaleString()}</span>` : ''}
      ${itinerary.travel_style ? `<span>🎯 ${itinerary.travel_style}</span>` : ''}
    </div>
  </div>

  ${aiExplanation?.explanation?.highlights?.length > 0 ? `
  <div class="section">
    <h2 class="section-title">✨ Trip Highlights</h2>
    <div class="highlights">
      ${aiExplanation.explanation.highlights.map((h: string) => `<span class="highlight-tag">${h}</span>`).join('')}
    </div>
  </div>
  ` : ''}

  <div class="section">
    <h2 class="section-title">📋 Day-by-Day Itinerary</h2>
    ${(!itinerary.itinerary_days || itinerary.itinerary_days.length === 0) ? `
      <div style="text-align: center; padding: 40px; color: #888;">
        <p style="font-size: 18px; margin-bottom: 8px;">📭 No itinerary days found</p>
        <p style="font-size: 14px;">This itinerary may have been created before a recent update. Please generate a new itinerary to get full day-by-day content.</p>
      </div>
    ` : itinerary.itinerary_days
      ?.sort((a: any, b: any) => a.day_number - b.day_number)
      .map((day: any) => `
        <div class="day-card">
          <div class="day-header">
            <div class="day-number">${day.day_number}</div>
            <div>
              <div class="day-title">${day.title || `Day ${day.day_number}`}</div>
              ${day.date ? `<div class="day-date">${new Date(day.date).toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' })}</div>` : ''}
            </div>
          </div>
          ${day.description ? `<p style="color: #666; margin-bottom: 16px;">${day.description}</p>` : ''}
          ${day.activities?.sort((a: any, b: any) => a.order_index - b.order_index).map((act: any) => `
            <div class="activity">
              <div class="activity-title">${act.title}</div>
              ${act.location ? `<div class="activity-location">📍 ${act.location}</div>` : ''}
              ${act.description ? `<p style="color: #555; font-size: 14px; margin-top: 8px;">${act.description}</p>` : ''}
              <div class="activity-meta">
                ${act.duration_minutes ? `<span>⏱️ ${act.duration_minutes} min</span>` : ''}
                ${act.cost ? `<span>💰 ₹${act.cost}</span>` : ''}
                ${act.category ? `<span>🏷️ ${act.category}</span>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      `).join('')}
  }
  </div>

  ${aiExplanation?.explanation?.tips?.length > 0 ? `
  <div class="section">
    <h2 class="section-title">💡 Insider Tips</h2>
    <ul class="tips-list">
      ${aiExplanation.explanation.tips.map((tip: string) => `<li>${tip}</li>`).join('')}
    </ul>
  </div>
  ` : ''}

  ${aiExplanation?.transport ? `
  <div class="section">
    <h2 class="section-title">🚆 Transport Options</h2>
    <p><strong>Recommended:</strong> ${aiExplanation.transport.recommended}</p>
    ${aiExplanation.transport.options?.map((opt: any) => `
      <div class="activity" style="margin-top: 12px;">
        <div class="activity-title">${opt.mode.charAt(0).toUpperCase() + opt.mode.slice(1)} - ${opt.name}</div>
        <div class="activity-meta">
          <span>⏱️ ${opt.duration}</span>
          <span>💰 ₹${opt.cost?.toLocaleString()}</span>
        </div>
        <p style="color: #666; font-size: 13px; margin-top: 8px;">💡 ${opt.bookingTip}</p>
      </div>
    `).join('')}
  </div>
  ` : ''}

  <div class="footer">
    <p>Generated with ❤️ by <strong>TripSage AI</strong></p>
    <p style="margin-top: 8px;">Your intelligent travel companion for exploring India</p>
  </div>
</body>
</html>`;

    return new Response(
      JSON.stringify({ html, success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to generate PDF" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
