
-- Create table for shared group location tracking (Life360-like)
CREATE TABLE public.shared_group_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shared_group_id uuid NOT NULL REFERENCES public.shared_trip_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  latitude numeric NOT NULL,
  longitude numeric NOT NULL,
  accuracy numeric,
  speed numeric,
  heading numeric,
  altitude numeric,
  battery_level integer,
  is_sharing boolean DEFAULT true,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(shared_group_id, user_id)
);

-- Enable RLS
ALTER TABLE public.shared_group_locations ENABLE ROW LEVEL SECURITY;

-- Participants can view locations of other participants in the same shared group
CREATE POLICY "Participants can view group locations"
ON public.shared_group_locations
FOR SELECT
USING (is_shared_group_participant(auth.uid(), shared_group_id));

-- Users can insert/update their own location
CREATE POLICY "Users can upsert own location"
ON public.shared_group_locations
FOR INSERT
WITH CHECK (auth.uid() = user_id AND is_shared_group_participant(auth.uid(), shared_group_id));

CREATE POLICY "Users can update own location"
ON public.shared_group_locations
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own location"
ON public.shared_group_locations
FOR DELETE
USING (auth.uid() = user_id);

-- Enable realtime for live location updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.shared_group_locations;
