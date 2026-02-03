-- Shared Trip Communication Groups
-- Optional feature: Multiple families can opt-in to a shared group for a specific trip

-- Table for shared communication groups (one per trip, created on demand)
CREATE TABLE public.shared_trip_groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  trip_id UUID NOT NULL REFERENCES public.group_trips(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  invite_code TEXT DEFAULT generate_invite_code(),
  is_active BOOLEAN DEFAULT true,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE, -- Auto-expire after trip ends
  UNIQUE(trip_id) -- Only one shared group per trip
);

-- Table for families who opted into the shared group
CREATE TABLE public.shared_trip_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  shared_group_id UUID NOT NULL REFERENCES public.shared_trip_groups(id) ON DELETE CASCADE,
  family_group_id UUID NOT NULL REFERENCES public.user_groups(id) ON DELETE CASCADE,
  representative_user_id UUID NOT NULL,
  representative_phone TEXT NOT NULL,
  representative_name TEXT,
  opted_in_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  is_active BOOLEAN DEFAULT true,
  UNIQUE(shared_group_id, family_group_id) -- One opt-in per family per shared group
);

-- Messages in shared groups
CREATE TABLE public.shared_trip_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  shared_group_id UUID NOT NULL REFERENCES public.shared_trip_groups(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  sender_name TEXT NOT NULL,
  sender_family_name TEXT,
  message_type TEXT NOT NULL DEFAULT 'general', -- general, safety, arrival, sos
  content TEXT NOT NULL,
  location_lat NUMERIC,
  location_lng NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  delivery_status TEXT DEFAULT 'pending'
);

-- Enable RLS on all tables
ALTER TABLE public.shared_trip_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_trip_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_trip_messages ENABLE ROW LEVEL SECURITY;

-- Helper function to check if user is participant in shared group
CREATE OR REPLACE FUNCTION public.is_shared_group_participant(_user_id UUID, _shared_group_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.shared_trip_participants stp
    JOIN public.user_group_members ugm ON ugm.group_id = stp.family_group_id
    WHERE stp.shared_group_id = _shared_group_id
    AND ugm.user_id = _user_id
    AND stp.is_active = true
  )
$$;

-- RLS Policies for shared_trip_groups
CREATE POLICY "Participants can view shared groups"
ON public.shared_trip_groups FOR SELECT
USING (is_shared_group_participant(auth.uid(), id) OR created_by = auth.uid());

CREATE POLICY "Users can create shared groups for their trips"
ON public.shared_trip_groups FOR INSERT
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Creators can update their shared groups"
ON public.shared_trip_groups FOR UPDATE
USING (created_by = auth.uid());

CREATE POLICY "Creators can delete their shared groups"
ON public.shared_trip_groups FOR DELETE
USING (created_by = auth.uid());

-- RLS Policies for shared_trip_participants
CREATE POLICY "Participants can view other participants"
ON public.shared_trip_participants FOR SELECT
USING (is_shared_group_participant(auth.uid(), shared_group_id) OR representative_user_id = auth.uid());

CREATE POLICY "Users can opt-in their family"
ON public.shared_trip_participants FOR INSERT
WITH CHECK (auth.uid() = representative_user_id);

CREATE POLICY "Representatives can update their participation"
ON public.shared_trip_participants FOR UPDATE
USING (representative_user_id = auth.uid());

CREATE POLICY "Representatives can opt-out"
ON public.shared_trip_participants FOR DELETE
USING (representative_user_id = auth.uid());

-- RLS Policies for shared_trip_messages
CREATE POLICY "Participants can view messages"
ON public.shared_trip_messages FOR SELECT
USING (is_shared_group_participant(auth.uid(), shared_group_id));

CREATE POLICY "Participants can send messages"
ON public.shared_trip_messages FOR INSERT
WITH CHECK (is_shared_group_participant(auth.uid(), shared_group_id) AND sender_id = auth.uid());

-- Enable realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.shared_trip_messages;