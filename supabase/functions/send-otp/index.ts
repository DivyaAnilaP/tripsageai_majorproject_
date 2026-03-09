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

    const cleanPhone = phone_number.replace(/\D/g, '');
    
    if (cleanPhone.length < 10 || cleanPhone.length > 12) {
      return new Response(
        JSON.stringify({ error: 'Invalid phone number format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const MSG91_AUTH_KEY = Deno.env.get('MSG91_AUTH_KEY');
    const MSG91_TEMPLATE_ID = Deno.env.get('MSG91_TEMPLATE_ID');
    const MSG91_SENDER_ID = Deno.env.get('MSG91_SENDER_ID');

    if (!MSG91_AUTH_KEY || !MSG91_TEMPLATE_ID) {
      return new Response(
        JSON.stringify({ error: 'SMS service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                     req.headers.get('cf-connecting-ip') || 
                     'unknown';

    // Run BOTH rate limit checks in parallel
    const [phoneRateResult, ipRateResult] = await Promise.all([
      supabase
        .from('rate_limit_logs')
        .select('id')
        .eq('identifier', `phone:${cleanPhone}`)
        .eq('action', 'send_otp')
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()),
      supabase
        .from('rate_limit_logs')
        .select('id')
        .eq('identifier', `ip:${clientIp}`)
        .eq('action', 'send_otp')
        .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString()),
    ]);

    if (phoneRateResult.data && phoneRateResult.data.length >= 5) {
      return new Response(
        JSON.stringify({ error: 'Too many OTP requests for this phone number. Please try again later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (ipRateResult.data && ipRateResult.data.length >= 10) {
      return new Response(
        JSON.stringify({ error: 'Too many requests. Please try again later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate OTP and hash it
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(otp));
    const otpHash = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');

    const mobileWithCountry = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    // Run delete old OTP, insert new OTP, log rate limits, AND send SMS all in parallel
    const [_deleteResult, insertResult, _rateLogResult, msg91Response] = await Promise.all([
      // Delete old OTPs
      supabase.from('otp_verifications').delete().eq('phone_number', cleanPhone),
      // Insert new OTP
      supabase.from('otp_verifications').insert({
        phone_number: cleanPhone,
        otp_hash: otpHash,
        expires_at: expiresAt.toISOString(),
      }),
      // Log rate limits
      supabase.from('rate_limit_logs').insert([
        { identifier: `phone:${cleanPhone}`, action: 'send_otp' },
        { identifier: `ip:${clientIp}`, action: 'send_otp' },
      ]),
      // Send OTP via MSG91 simultaneously
      fetch('https://control.msg91.com/api/v5/otp', {
        method: 'POST',
        headers: {
          'authkey': MSG91_AUTH_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          template_id: MSG91_TEMPLATE_ID,
          mobile: mobileWithCountry,
          otp,
          otp_expiry: 5,
          realTimeResponse: 1,
          ...(MSG91_SENDER_ID ? { sender: MSG91_SENDER_ID } : {}),
        }),
      }),
    ]);

    if (insertResult.error) {
      console.error('Failed to store OTP:', insertResult.error);
      return new Response(
        JSON.stringify({ error: 'Failed to generate OTP' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const msg91Data = await msg91Response.json();

    const isAccepted =
      msg91Response.ok &&
      (msg91Data?.type === 'success' || msg91Data?.message === 'OTP sent successfully');

    if (!isAccepted) {
      console.error('MSG91 error:', { status: msg91Response.status, data: msg91Data });
      return new Response(
        JSON.stringify({ error: msg91Data?.message || 'Failed to send OTP. Please try again.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Cleanup old rate limit logs periodically (fire-and-forget, 1% chance)
    if (Math.random() < 0.01) {
      supabase.rpc('cleanup_rate_limit_logs').then(() => {});
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'OTP sent successfully',
        phone: cleanPhone.slice(-4)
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
