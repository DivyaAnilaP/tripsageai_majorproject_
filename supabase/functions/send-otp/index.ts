import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { phone_number } = await req.json();

    if (!phone_number) {
      return new Response(
        JSON.stringify({ error: 'Phone number is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Clean phone number - remove spaces, dashes, etc.
    const cleanPhone = phone_number.replace(/\D/g, '');
    
    // Validate phone format (Indian number: 10 digits or with country code)
    if (cleanPhone.length < 10 || cleanPhone.length > 12) {
      return new Response(
        JSON.stringify({ error: 'Invalid phone number format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const MSG91_AUTH_KEY = Deno.env.get('MSG91_AUTH_KEY');
    const MSG91_TEMPLATE_ID = Deno.env.get('MSG91_TEMPLATE_ID');

    if (!MSG91_AUTH_KEY || !MSG91_TEMPLATE_ID) {
      console.error('MSG91 credentials not configured');
      return new Response(
        JSON.stringify({ error: 'SMS service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // --- Rate Limiting ---
    // Get client IP for rate limiting
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                     req.headers.get('cf-connecting-ip') || 
                     'unknown';

    // Check phone-based rate limit: max 5 OTP requests per phone per day
    const { data: phoneRateLogs } = await supabase
      .from('rate_limit_logs')
      .select('id')
      .eq('identifier', `phone:${cleanPhone}`)
      .eq('action', 'send_otp')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    if (phoneRateLogs && phoneRateLogs.length >= 5) {
      return new Response(
        JSON.stringify({ error: 'Too many OTP requests for this phone number. Please try again later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check IP-based rate limit: max 10 OTP requests per IP per hour
    const { data: ipRateLogs } = await supabase
      .from('rate_limit_logs')
      .select('id')
      .eq('identifier', `ip:${clientIp}`)
      .eq('action', 'send_otp')
      .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString());

    if (ipRateLogs && ipRateLogs.length >= 10) {
      return new Response(
        JSON.stringify({ error: 'Too many requests. Please try again later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Log rate limit entries
    await supabase.from('rate_limit_logs').insert([
      { identifier: `phone:${cleanPhone}`, action: 'send_otp' },
      { identifier: `ip:${clientIp}`, action: 'send_otp' },
    ]);

    // Clean up old rate limit logs periodically (1% chance per request)
    if (Math.random() < 0.01) {
      await supabase.rpc('cleanup_rate_limit_logs');
    }

    // --- End Rate Limiting ---

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Delete any existing OTPs for this phone
    await supabase
      .from('otp_verifications')
      .delete()
      .eq('phone_number', cleanPhone);

    // Store new OTP (hashed)
    const encoder = new TextEncoder();
    const data = encoder.encode(otp);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const otpHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    const { error: insertError } = await supabase
      .from('otp_verifications')
      .insert({
        phone_number: cleanPhone,
        otp_hash: otpHash,
        expires_at: expiresAt.toISOString(),
      });

    if (insertError) {
      console.error('Failed to store OTP:', insertError);
      return new Response(
        JSON.stringify({ error: 'Failed to generate OTP' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Send OTP via MSG91
    const mobileWithCountry = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    
    const msg91Response = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        'authkey': MSG91_AUTH_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: MSG91_TEMPLATE_ID,
        mobile: mobileWithCountry,
        otp: otp,
      }),
    });

    const msg91Data = await msg91Response.json();
    console.log('MSG91 Response:', msg91Data);

    if (msg91Data.type !== 'success') {
      console.error('MSG91 error:', msg91Data);
      return new Response(
        JSON.stringify({ error: 'Failed to send OTP. Please try again.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'OTP sent successfully',
        phone: cleanPhone.slice(-4) // Return last 4 digits for display
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in send-otp:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
