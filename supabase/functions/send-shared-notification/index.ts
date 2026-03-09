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
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });
    
    const supabaseService = createClient(supabaseUrl, supabaseServiceKey);

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { shared_group_id, message_type, content } = await req.json();

    if (!shared_group_id || !message_type || !content) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get shared group details
    const { data: sharedGroup, error: groupError } = await supabaseService
      .from('shared_trip_groups')
      .select('name, is_active')
      .eq('id', shared_group_id)
      .single();

    if (groupError || !sharedGroup || !sharedGroup.is_active) {
      return new Response(
        JSON.stringify({ error: 'Shared group not found or inactive' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get sender's info
    const { data: senderParticipant } = await supabaseService
      .from('shared_trip_participants')
      .select('representative_name, family_group_id, user_groups(name)')
      .eq('shared_group_id', shared_group_id)
      .eq('representative_user_id', user.id)
      .single();

    if (!senderParticipant) {
      return new Response(
        JSON.stringify({ error: 'You are not a participant in this shared group' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get all OTHER participants' phone numbers (exclude sender)
    const { data: participants, error: participantsError } = await supabaseService
      .from('shared_trip_participants')
      .select('representative_phone, representative_name')
      .eq('shared_group_id', shared_group_id)
      .eq('is_active', true)
      .neq('representative_user_id', user.id);

    if (participantsError) {
      console.error('Failed to get participants:', participantsError);
      return new Response(
        JSON.stringify({ error: 'Failed to get group participants' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!participants || participants.length === 0) {
      console.log('No other participants to notify');
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No other participants to notify',
          recipients_count: 0 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const MSG91_AUTH_KEY = Deno.env.get('MSG91_AUTH_KEY');
    const MSG91_SENDER_ID = Deno.env.get('MSG91_SENDER_ID') || 'TRPSGE';

    if (!MSG91_AUTH_KEY) {
      console.error('MSG91 not configured');
      return new Response(
        JSON.stringify({ error: 'SMS service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const senderFamilyName = (senderParticipant.user_groups as any)?.name || 'A family';
    const senderName = senderParticipant.representative_name || 'Someone';
    
    const messagePrefix = message_type === 'sos' 
      ? '🚨 EMERGENCY ALERT' 
      : message_type === 'safety' 
        ? '⚠️ Safety Update' 
        : '📢 Trip Update';

    const smsMessage = `${messagePrefix}\n${senderName} (${senderFamilyName}):\n${content}\n- TripSage AI Relatives`;

    // Format phone numbers
    const phoneNumbers = participants
      .map(p => {
        const clean = p.representative_phone.replace(/\D/g, '');
        return clean.length === 10 ? `91${clean}` : clean;
      })
      .filter(Boolean);

    console.log(`Sending ${message_type} notification to ${phoneNumbers.length} families`);

    // Send via MSG91
    const msg91Response = await fetch('https://control.msg91.com/api/v5/flow/', {
      method: 'POST',
      headers: {
        'authkey': MSG91_AUTH_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: MSG91_SENDER_ID,
        short_url: '0',
        mobiles: phoneNumbers.join(','),
        message: smsMessage,
      }),
    });

    const msg91Data = await msg91Response.json();
    console.log('MSG91 Response:', msg91Data);

    const success = msg91Data.type === 'success';

    return new Response(
      JSON.stringify({ 
        success,
        message: success ? 'Notifications sent successfully' : 'Failed to send some notifications',
        recipients_count: phoneNumbers.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in send-shared-notification:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
