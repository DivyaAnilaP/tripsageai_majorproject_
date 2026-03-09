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
    
    // Client for user context
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });
    
    // Service client for sending SMS
    const supabaseService = createClient(supabaseUrl, supabaseServiceKey);

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { 
      group_id, 
      trip_id, 
      notification_type, 
      title, 
      message, 
      location_lat, 
      location_lng,
      delivery_channel = 'sms'
    } = await req.json();

    if (!group_id || !notification_type || !title || !message) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify user is member of the group
    const { data: membership, error: memberError } = await supabaseClient
      .from('user_group_members')
      .select('phone_number, display_name')
      .eq('group_id', group_id)
      .eq('user_id', user.id)
      .single();

    if (memberError || !membership) {
      return new Response(
        JSON.stringify({ error: 'You are not a member of this group' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get all group members' phone numbers (excluding sender for non-solo groups)
    const { data: groupData } = await supabaseClient
      .from('user_groups')
      .select('group_type')
      .eq('id', group_id)
      .single();

    const isSoloGroup = groupData?.group_type === 'solo';

    const { data: members, error: membersError } = await supabaseService
      .from('user_group_members')
      .select('phone_number, display_name')
      .eq('group_id', group_id)
      .neq('user_id', isSoloGroup ? '' : user.id); // For solo, include self; otherwise exclude

    if (membersError) {
      console.error('Failed to get members:', membersError);
      return new Response(
        JSON.stringify({ error: 'Failed to get group members' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Store notification in database
    const { data: notification, error: notifError } = await supabaseClient
      .from('trip_notifications')
      .insert({
        group_id,
        trip_id: trip_id || null,
        sender_id: user.id,
        sender_phone: membership.phone_number,
        notification_type,
        title,
        message,
        location_lat: location_lat || null,
        location_lng: location_lng || null,
        delivery_channel,
        delivery_status: 'pending',
      })
      .select()
      .single();

    if (notifError) {
      console.error('Failed to store notification:', notifError);
      return new Response(
        JSON.stringify({ error: 'Failed to create notification' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // For solo groups, don't send SMS to anyone
    if (isSoloGroup) {
      await supabaseService
        .from('trip_notifications')
        .update({ delivery_status: 'delivered' })
        .eq('id', notification.id);

      return new Response(
        JSON.stringify({ 
          success: true, 
          notification_id: notification.id,
          message: 'Solo trip notification logged (no SMS sent)'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Send SMS/WhatsApp to all members
    const MSG91_AUTH_KEY = Deno.env.get('MSG91_AUTH_KEY');
    const MSG91_SENDER_ID = Deno.env.get('MSG91_SENDER_ID') || 'TRPSGE';

    if (!MSG91_AUTH_KEY) {
      console.error('MSG91 not configured');
      await supabaseService
        .from('trip_notifications')
        .update({ delivery_status: 'failed' })
        .eq('id', notification.id);

      return new Response(
        JSON.stringify({ error: 'SMS service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const senderName = membership.display_name || 'A group member';
    const smsMessage = `${title}\n${senderName}: ${message}\n- TripSage AI`;

    const phoneNumbers = members
      ?.map(m => {
        const clean = m.phone_number.replace(/\D/g, '');
        return clean.length === 10 ? `91${clean}` : clean;
      })
      .filter(Boolean) || [];

    if (phoneNumbers.length === 0) {
      await supabaseService
        .from('trip_notifications')
        .update({ delivery_status: 'delivered' })
        .eq('id', notification.id);

      return new Response(
        JSON.stringify({ 
          success: true, 
          notification_id: notification.id,
          message: 'No recipients to notify'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Send via MSG91 Flow API for bulk SMS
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
    console.log('MSG91 Bulk SMS Response:', msg91Data);

    const deliveryStatus = msg91Data.type === 'success' ? 'sent' : 'failed';

    await supabaseService
      .from('trip_notifications')
      .update({ delivery_status: deliveryStatus })
      .eq('id', notification.id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        notification_id: notification.id,
        recipients_count: phoneNumbers.length,
        delivery_status: deliveryStatus,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in send-notification:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
