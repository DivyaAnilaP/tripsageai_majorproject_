-- =====================================================
-- COMPLETE PHONE-BASED GROUP & TRIP SYSTEM
-- =====================================================

-- 1. Create new group type enum (family, solo, group)
CREATE TYPE public.user_group_type AS ENUM ('family', 'solo', 'group');

-- 2. Create new group role enum (admin, member)
CREATE TYPE public.user_group_role AS ENUM ('admin', 'member');

-- 3. Add phone_number to profiles (for phone-based identity)
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS phone_number TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS otp_secret TEXT;

-- Create index for phone lookups
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles(phone_number);

-- 4. Create user_groups table (groups are PEOPLE, not destinations)
CREATE TABLE public.user_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  group_type public.user_group_type NOT NULL DEFAULT 'family',
  admin_user_id UUID NOT NULL,
  admin_phone TEXT NOT NULL,
  invite_code TEXT UNIQUE DEFAULT public.generate_invite_code(),
  max_members INTEGER DEFAULT 50,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Create user_group_members table (membership)
CREATE TABLE public.user_group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.user_groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  phone_number TEXT NOT NULL,
  display_name TEXT,
  role public.user_group_role NOT NULL DEFAULT 'member',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_active_at TIMESTAMPTZ,
  UNIQUE(group_id, phone_number)
);

CREATE INDEX IF NOT EXISTS idx_group_members_phone ON public.user_group_members(phone_number);
CREATE INDEX IF NOT EXISTS idx_group_members_group ON public.user_group_members(group_id);

-- 6. Create group_trips table (trips belong to groups)
CREATE TABLE public.group_trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.user_groups(id) ON DELETE CASCADE,
  destination TEXT NOT NULL,
  destination_lat NUMERIC,
  destination_lng NUMERIC,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'completed', 'cancelled')),
  notes TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_group_trips_group ON public.group_trips(group_id);

-- 7. Create trip_notifications table (notification logs)
CREATE TABLE public.trip_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.user_groups(id) ON DELETE CASCADE,
  trip_id UUID REFERENCES public.group_trips(id) ON DELETE SET NULL,
  sender_id UUID NOT NULL,
  sender_phone TEXT NOT NULL,
  notification_type TEXT NOT NULL CHECK (notification_type IN (
    'trip_started', 'trip_ended', 'member_reached', 
    'delay_alert', 'emergency_sos', 'member_joined', 
    'member_left', 'custom_message', 'safety_checkin'
  )),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  location_lat NUMERIC,
  location_lng NUMERIC,
  delivery_status TEXT DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'sent', 'delivered', 'failed')),
  delivery_channel TEXT DEFAULT 'sms' CHECK (delivery_channel IN ('sms', 'whatsapp', 'push', 'all')),
  read_by UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trip_notifications_group ON public.trip_notifications(group_id);

-- 8. Create OTP verification logs
CREATE TABLE public.otp_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  verified BOOLEAN DEFAULT false,
  attempts INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_otp_phone ON public.otp_verifications(phone_number);

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS on all new tables
ALTER TABLE public.user_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otp_verifications ENABLE ROW LEVEL SECURITY;

-- Helper function: Check if user is member of a user_group
CREATE OR REPLACE FUNCTION public.is_user_group_member(_user_id UUID, _group_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_group_members
    WHERE user_id = _user_id AND group_id = _group_id
  )
$$;

-- Helper function: Check if user is admin of a user_group
CREATE OR REPLACE FUNCTION public.is_user_group_admin(_user_id UUID, _group_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_group_members
    WHERE user_id = _user_id AND group_id = _group_id AND role = 'admin'
  )
$$;

-- USER_GROUPS policies
CREATE POLICY "Users can view groups they belong to"
ON public.user_groups FOR SELECT
USING (is_user_group_member(auth.uid(), id) OR admin_user_id = auth.uid());

CREATE POLICY "Users can create groups"
ON public.user_groups FOR INSERT
WITH CHECK (auth.uid() = admin_user_id);

CREATE POLICY "Admins can update their groups"
ON public.user_groups FOR UPDATE
USING (is_user_group_admin(auth.uid(), id));

CREATE POLICY "Admins can delete their groups"
ON public.user_groups FOR DELETE
USING (admin_user_id = auth.uid());

-- USER_GROUP_MEMBERS policies
CREATE POLICY "Members can view group members"
ON public.user_group_members FOR SELECT
USING (is_user_group_member(auth.uid(), group_id));

CREATE POLICY "Users can join groups"
ON public.user_group_members FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own membership"
ON public.user_group_members FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can update any membership"
ON public.user_group_members FOR UPDATE
USING (is_user_group_admin(auth.uid(), group_id));

CREATE POLICY "Admins or self can remove membership"
ON public.user_group_members FOR DELETE
USING (is_user_group_admin(auth.uid(), group_id) OR auth.uid() = user_id);

-- GROUP_TRIPS policies
CREATE POLICY "Members can view group trips"
ON public.group_trips FOR SELECT
USING (is_user_group_member(auth.uid(), group_id));

CREATE POLICY "Members can create trips"
ON public.group_trips FOR INSERT
WITH CHECK (is_user_group_member(auth.uid(), group_id) AND auth.uid() = created_by);

CREATE POLICY "Admins can update trips"
ON public.group_trips FOR UPDATE
USING (is_user_group_admin(auth.uid(), group_id));

CREATE POLICY "Admins can delete trips"
ON public.group_trips FOR DELETE
USING (is_user_group_admin(auth.uid(), group_id));

-- TRIP_NOTIFICATIONS policies
CREATE POLICY "Members can view group notifications"
ON public.trip_notifications FOR SELECT
USING (is_user_group_member(auth.uid(), group_id));

CREATE POLICY "Members can send notifications"
ON public.trip_notifications FOR INSERT
WITH CHECK (is_user_group_member(auth.uid(), group_id) AND auth.uid() = sender_id);

CREATE POLICY "Sender can update own notification"
ON public.trip_notifications FOR UPDATE
USING (auth.uid() = sender_id);

-- OTP_VERIFICATIONS policies (edge function access only)
CREATE POLICY "Service role only"
ON public.otp_verifications FOR ALL
USING (auth.uid() IS NOT NULL);

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.trip_notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_group_members;

-- Trigger for updated_at
CREATE TRIGGER update_user_groups_updated_at
BEFORE UPDATE ON public.user_groups
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_group_trips_updated_at
BEFORE UPDATE ON public.group_trips
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();