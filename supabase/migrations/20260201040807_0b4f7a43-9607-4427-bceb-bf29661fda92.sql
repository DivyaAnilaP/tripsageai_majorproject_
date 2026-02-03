-- Create enum for group types
CREATE TYPE public.trip_group_type AS ENUM (
  'family',
  'college',
  'corporate',
  'tourism_board',
  'friends'
);

-- Create enum for member roles
CREATE TYPE public.group_member_role AS ENUM (
  'organizer',
  'member'
);

-- Create enum for member status
CREATE TYPE public.member_status AS ENUM (
  'traveling',
  'reached',
  'delayed',
  'offline'
);

-- Create enum for safety status
CREATE TYPE public.safety_status AS ENUM (
  'safe',
  'delayed',
  'emergency',
  'pending'
);

-- Create trip_groups table
CREATE TABLE public.trip_groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  itinerary_id UUID REFERENCES public.itineraries(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  group_type public.trip_group_type NOT NULL DEFAULT 'family',
  created_by UUID NOT NULL,
  invite_code TEXT NOT NULL UNIQUE,
  description TEXT,
  max_members INTEGER DEFAULT 50,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create group_members table
CREATE TABLE public.group_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES public.trip_groups(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  role public.group_member_role NOT NULL DEFAULT 'member',
  vehicle_name TEXT,
  phone_number TEXT,
  status public.member_status DEFAULT 'offline',
  display_name TEXT,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(group_id, user_id)
);

-- Create location_updates table
CREATE TABLE public.location_updates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  member_id UUID REFERENCES public.group_members(id) ON DELETE CASCADE NOT NULL,
  latitude NUMERIC NOT NULL,
  longitude NUMERIC NOT NULL,
  accuracy NUMERIC,
  speed NUMERIC,
  heading NUMERIC,
  altitude NUMERIC,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  battery_level INTEGER
);

-- Create safety_checkins table
CREATE TABLE public.safety_checkins (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  member_id UUID REFERENCES public.group_members(id) ON DELETE CASCADE NOT NULL,
  group_id UUID REFERENCES public.trip_groups(id) ON DELETE CASCADE NOT NULL,
  checkpoint_name TEXT NOT NULL,
  status public.safety_status NOT NULL DEFAULT 'pending',
  message TEXT,
  location_lat NUMERIC,
  location_lng NUMERIC,
  confirmed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create evacuation_plans table
CREATE TABLE public.evacuation_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  itinerary_id UUID REFERENCES public.itineraries(id) ON DELETE CASCADE NOT NULL,
  emergency_contacts JSONB DEFAULT '[]'::jsonb,
  evacuation_routes JSONB DEFAULT '[]'::jsonb,
  nearest_hospitals JSONB DEFAULT '[]'::jsonb,
  police_stations JSONB DEFAULT '[]'::jsonb,
  disaster_protocols JSONB DEFAULT '{}'::jsonb,
  embassy_contacts JSONB DEFAULT '[]'::jsonb,
  local_emergency_numbers JSONB DEFAULT '{}'::jsonb,
  ai_generated BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create checkpoints table for trip milestones
CREATE TABLE public.trip_checkpoints (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES public.trip_groups(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  expected_arrival TIMESTAMP WITH TIME ZONE,
  location_lat NUMERIC,
  location_lng NUMERIC,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.trip_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.location_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evacuation_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_checkpoints ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check group membership
CREATE OR REPLACE FUNCTION public.is_group_member(_user_id UUID, _group_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.group_members
    WHERE user_id = _user_id AND group_id = _group_id
  )
$$;

-- Create security definer function to check if user is group organizer
CREATE OR REPLACE FUNCTION public.is_group_organizer(_user_id UUID, _group_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.group_members
    WHERE user_id = _user_id AND group_id = _group_id AND role = 'organizer'
  )
$$;

-- RLS Policies for trip_groups
CREATE POLICY "Users can view groups they belong to"
ON public.trip_groups
FOR SELECT
USING (
  public.is_group_member(auth.uid(), id) OR created_by = auth.uid()
);

CREATE POLICY "Users can create groups"
ON public.trip_groups
FOR INSERT
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Organizers can update their groups"
ON public.trip_groups
FOR UPDATE
USING (public.is_group_organizer(auth.uid(), id));

CREATE POLICY "Organizers can delete their groups"
ON public.trip_groups
FOR DELETE
USING (created_by = auth.uid());

-- RLS Policies for group_members
CREATE POLICY "Members can view group members"
ON public.group_members
FOR SELECT
USING (public.is_group_member(auth.uid(), group_id));

CREATE POLICY "Users can join groups"
ON public.group_members
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own membership"
ON public.group_members
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Organizers can remove members"
ON public.group_members
FOR DELETE
USING (
  public.is_group_organizer(auth.uid(), group_id) OR auth.uid() = user_id
);

-- RLS Policies for location_updates
CREATE POLICY "Group members can view location updates"
ON public.location_updates
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.id = location_updates.member_id
    AND public.is_group_member(auth.uid(), gm.group_id)
  )
);

CREATE POLICY "Members can insert own location"
ON public.location_updates
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.id = location_updates.member_id
    AND gm.user_id = auth.uid()
  )
);

-- RLS Policies for safety_checkins
CREATE POLICY "Group members can view checkins"
ON public.safety_checkins
FOR SELECT
USING (public.is_group_member(auth.uid(), group_id));

CREATE POLICY "Members can create own checkins"
ON public.safety_checkins
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.id = safety_checkins.member_id
    AND gm.user_id = auth.uid()
  )
);

CREATE POLICY "Members can update own checkins"
ON public.safety_checkins
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.id = safety_checkins.member_id
    AND gm.user_id = auth.uid()
  )
);

-- RLS Policies for evacuation_plans
CREATE POLICY "Itinerary owners can manage evacuation plans"
ON public.evacuation_plans
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.itineraries i
    WHERE i.id = evacuation_plans.itinerary_id
    AND (i.user_id = auth.uid() OR i.is_public = true)
  )
);

-- RLS Policies for trip_checkpoints
CREATE POLICY "Group members can view checkpoints"
ON public.trip_checkpoints
FOR SELECT
USING (public.is_group_member(auth.uid(), group_id));

CREATE POLICY "Organizers can manage checkpoints"
ON public.trip_checkpoints
FOR ALL
USING (public.is_group_organizer(auth.uid(), group_id));

-- Create trigger to update updated_at
CREATE TRIGGER update_trip_groups_updated_at
BEFORE UPDATE ON public.trip_groups
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_evacuation_plans_updated_at
BEFORE UPDATE ON public.evacuation_plans
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to generate unique invite code
CREATE OR REPLACE FUNCTION public.generate_invite_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN result;
END;
$$;

-- Enable realtime for location_updates and safety_checkins
ALTER PUBLICATION supabase_realtime ADD TABLE public.location_updates;
ALTER PUBLICATION supabase_realtime ADD TABLE public.safety_checkins;
ALTER PUBLICATION supabase_realtime ADD TABLE public.group_members;