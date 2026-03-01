import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { itineraryId, recipientEmail, userName } = await req.json();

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

    // Use service role to fetch itinerary but check ownership/public status
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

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

    console.log(`Exporting itinerary ${itineraryId} to ${recipientEmail} for user ${user.id}`);

    // Generate HTML content for the email
    const htmlContent = generateItineraryHTML(itinerary, userName);

    // Send email with the itinerary
    const { data: emailData, error: emailError } = await resend.emails.send({
      from: "TripSage <noreply@resend.dev>",
      to: [recipientEmail],
      subject: `Your Itinerary: ${itinerary.title}`,
      html: htmlContent,
    });

    if (emailError) {
      console.error("Resend error:", emailError);
      throw new Error(`Failed to send email: ${emailError.message}`);
    }

    console.log("Email sent successfully:", emailData);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Itinerary sent to your email!",
        emailId: emailData?.id 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error exporting itinerary:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: "Failed to export itinerary" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function generateItineraryHTML(itinerary: any, userName: string): string {
  const sortedDays = itinerary.itinerary_days?.sort((a: any, b: any) => a.day_number - b.day_number) || [];
  
  const daysHtml = sortedDays.map((day: any) => {
    const sortedActivities = day.activities?.sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0)) || [];
    
    const activitiesHtml = sortedActivities.map((activity: any) => `
      <div style="background: #f8f9fa; border-radius: 8px; padding: 12px; margin: 8px 0; border-left: 4px solid #10b981;">
        <div style="display: flex; justify-content: space-between; align-items: start;">
          <div>
            <strong style="color: #1f2937; font-size: 14px;">${activity.title}</strong>
            ${activity.location ? `<div style="color: #6b7280; font-size: 12px; margin-top: 4px;">📍 ${activity.location}</div>` : ''}
          </div>
          <div style="text-align: right; font-size: 12px; color: #6b7280;">
            ${activity.duration_minutes ? `⏱ ${activity.duration_minutes} min` : ''}
            ${activity.cost ? `<br>₹${activity.cost}` : ''}
          </div>
        </div>
        ${activity.description ? `<p style="color: #4b5563; font-size: 13px; margin: 8px 0 0 0;">${activity.description}</p>` : ''}
        ${activity.category ? `<span style="display: inline-block; background: #e5e7eb; color: #374151; padding: 2px 8px; border-radius: 12px; font-size: 11px; margin-top: 8px; text-transform: capitalize;">${activity.category}</span>` : ''}
      </div>
    `).join('');

    return `
      <div style="margin-bottom: 24px; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 16px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="background: white; color: #10b981; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold;">
              ${day.day_number}
            </div>
            <div>
              <div style="font-weight: 600; font-size: 16px;">${day.title || `Day ${day.day_number}`}</div>
              ${day.date ? `<div style="font-size: 12px; opacity: 0.9;">${new Date(day.date).toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' })}</div>` : ''}
            </div>
          </div>
        </div>
        <div style="padding: 16px;">
          ${day.description ? `<p style="color: #6b7280; margin: 0 0 12px 0;">${day.description}</p>` : ''}
          ${activitiesHtml || '<p style="color: #9ca3af; font-style: italic;">No activities planned yet</p>'}
        </div>
      </div>
    `;
  }).join('');

  const aiExplanation = itinerary.ai_explanation as any;
  const highlights = aiExplanation?.explanation?.highlights || aiExplanation?.highlights || [];
  const tips = aiExplanation?.explanation?.tips || aiExplanation?.tips || [];

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 20px;">
      <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
        
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 32px; text-align: center;">
          <h1 style="margin: 0 0 8px 0; font-size: 28px;">🗺️ TripSage</h1>
          <p style="margin: 0; opacity: 0.9;">Your AI-Powered Travel Companion</p>
        </div>

        <!-- Main Content -->
        <div style="padding: 24px;">
          <p style="color: #374151; font-size: 16px;">Hi ${userName || 'Traveler'},</p>
          <p style="color: #6b7280; font-size: 14px;">Here's your personalized travel itinerary. Have an amazing trip!</p>

          <!-- Itinerary Header -->
          <div style="background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border-radius: 12px; padding: 20px; margin: 20px 0; border: 1px solid #d1fae5;">
            <h2 style="margin: 0 0 8px 0; color: #1f2937; font-size: 22px;">${itinerary.title}</h2>
            <div style="display: flex; gap: 16px; flex-wrap: wrap; color: #6b7280; font-size: 14px;">
              ${itinerary.destination_name ? `<span>📍 ${itinerary.destination_name}</span>` : ''}
              ${itinerary.duration_days ? `<span>📅 ${itinerary.duration_days} days</span>` : ''}
              ${itinerary.budget ? `<span>💰 ₹${itinerary.budget.toLocaleString()}</span>` : ''}
            </div>
            ${itinerary.description ? `<p style="margin: 12px 0 0 0; color: #4b5563; font-size: 14px;">${itinerary.description}</p>` : ''}
          </div>

          <!-- Days -->
          <h3 style="color: #1f2937; font-size: 18px; margin: 24px 0 16px 0; border-bottom: 2px solid #10b981; padding-bottom: 8px;">📋 Day-by-Day Itinerary</h3>
          ${daysHtml || '<p style="color: #9ca3af;">No days added to this itinerary yet.</p>'}

          <!-- Highlights -->
          ${highlights.length > 0 ? `
            <div style="background: #fef3c7; border-radius: 12px; padding: 16px; margin: 20px 0;">
              <h4 style="margin: 0 0 12px 0; color: #92400e;">✨ Trip Highlights</h4>
              <ul style="margin: 0; padding-left: 20px; color: #78350f;">
                ${highlights.map((h: string) => `<li style="margin: 4px 0;">${h}</li>`).join('')}
              </ul>
            </div>
          ` : ''}

          <!-- Tips -->
          ${tips.length > 0 ? `
            <div style="background: #dbeafe; border-radius: 12px; padding: 16px; margin: 20px 0;">
              <h4 style="margin: 0 0 12px 0; color: #1e40af;">💡 Travel Tips</h4>
              <ul style="margin: 0; padding-left: 20px; color: #1e3a8a;">
                ${tips.map((t: string) => `<li style="margin: 4px 0;">${t}</li>`).join('')}
              </ul>
            </div>
          ` : ''}

        </div>

        <!-- Footer -->
        <div style="background: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="margin: 0 0 8px 0; color: #6b7280; font-size: 12px;">Generated by TripSage AI</p>
          <p style="margin: 0; color: #9ca3af; font-size: 11px;">Safe travels! 🌍✈️</p>
        </div>
      </div>
    </body>
    </html>
  `;
}
