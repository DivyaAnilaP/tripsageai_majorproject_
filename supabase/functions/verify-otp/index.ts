import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function generateSecurePassword(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { phone_number, otp, full_name } = await req.json();

    if (!phone_number || !otp) {
      return new Response(
        JSON.stringify({ error: 'Phone number and OTP are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const cleanPhone = phone_number.replace(/\D/g, '');
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Hash the provided OTP
    const encoder = new TextEncoder();
    const data = encoder.encode(otp);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const otpHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    // Verify OTP from database
    const { data: otpRecord, error: fetchError } = await supabase
      .from('otp_verifications')
      .select('*')
      .eq('phone_number', cleanPhone)
      .eq('otp_hash', otpHash)
      .eq('verified', false)
      .single();

    if (fetchError || !otpRecord) {
      // Increment attempts
      await supabase
        .from('otp_verifications')
        .update({ attempts: otpRecord?.attempts ? otpRecord.attempts + 1 : 1 })
        .eq('phone_number', cleanPhone);

      return new Response(
        JSON.stringify({ error: 'Invalid OTP' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check expiry
    if (new Date(otpRecord.expires_at) < new Date()) {
      return new Response(
        JSON.stringify({ error: 'OTP has expired. Please request a new one.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check attempts (max 3)
    if (otpRecord.attempts >= 3) {
      return new Response(
        JSON.stringify({ error: 'Too many attempts. Please request a new OTP.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Mark OTP as verified
    await supabase
      .from('otp_verifications')
      .update({ verified: true })
      .eq('id', otpRecord.id);

    // Check if user exists with this phone number
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('user_id')
      .eq('phone_number', cleanPhone)
      .single();

    let userId: string;
    let accessToken: string = '';
    let refreshToken: string = '';
    let isNewUser = false;

    if (existingProfile) {
      // User exists - sign them in using admin API (no password needed)
      userId = existingProfile.user_id;

      // Generate a new random password and update the user, then sign in
      const newPassword = generateSecurePassword();
      const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
        password: newPassword,
      });

      if (updateError) {
        console.error('Failed to update user password:', updateError);
        return new Response(
          JSON.stringify({ error: 'Failed to authenticate' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: userData } = await supabase.auth.admin.getUserById(userId);
      const tempEmail = userData.user?.email || `${cleanPhone}@phone.tripsage.app`;

      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: tempEmail,
        password: newPassword,
      });

      if (signInError) {
        console.error('SignIn error:', signInError);
        return new Response(
          JSON.stringify({ error: 'Failed to authenticate' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      accessToken = signInData.session?.access_token || '';
      refreshToken = signInData.session?.refresh_token || '';
    } else {
      // New user - create account with random password
      isNewUser = true;
      const tempEmail = `${cleanPhone}@phone.tripsage.app`;
      const securePassword = generateSecurePassword();

      const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
        email: tempEmail,
        password: securePassword,
        email_confirm: true,
        user_metadata: {
          phone_number: cleanPhone,
          full_name: full_name || '',
        },
      });

      if (createError) {
        console.error('Failed to create user:', createError);
        return new Response(
          JSON.stringify({ error: 'Failed to create account' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      userId = newUser.user.id;

      // Update profile with phone number
      await supabase
        .from('profiles')
        .update({ 
          phone_number: cleanPhone, 
          phone_verified: true,
          full_name: full_name || null,
        })
        .eq('user_id', userId);

      // Sign in the new user
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: tempEmail,
        password: securePassword,
      });

      if (signInError) {
        console.error('SignIn error for new user:', signInError);
        return new Response(
          JSON.stringify({ error: 'Account created but failed to sign in' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      accessToken = signInData.session?.access_token || '';
      refreshToken = signInData.session?.refresh_token || '';
    }

    // Clean up used OTP
    await supabase
      .from('otp_verifications')
      .delete()
      .eq('phone_number', cleanPhone);

    return new Response(
      JSON.stringify({ 
        success: true,
        is_new_user: isNewUser,
        user_id: userId,
        access_token: accessToken,
        refresh_token: refreshToken,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in verify-otp:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
