
-- 1) Create rate_limit_logs table for OTP rate limiting
CREATE TABLE public.rate_limit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  identifier text NOT NULL,
  action text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS (service role only)
ALTER TABLE public.rate_limit_logs ENABLE ROW LEVEL SECURITY;

-- No public policies - only service role accesses this table

-- Index for efficient lookups
CREATE INDEX idx_rate_limit_logs_identifier_action ON public.rate_limit_logs (identifier, action, created_at);

-- Auto-cleanup old entries (older than 24 hours)
CREATE OR REPLACE FUNCTION public.cleanup_rate_limit_logs()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = 'public'
AS $$
  DELETE FROM public.rate_limit_logs WHERE created_at < now() - interval '24 hours';
$$;

-- 2) Fix profiles SELECT policy - replace overly permissive with scoped policies
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- Users can always view their own profile
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

-- Users can view profiles of people in their groups (trip_groups)
CREATE POLICY "Users can view group member profiles"
ON public.profiles FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.group_members gm1
    JOIN public.group_members gm2 ON gm1.group_id = gm2.group_id
    WHERE gm1.user_id = auth.uid()
      AND gm2.user_id = profiles.user_id
  )
);

-- Users can view profiles of people in their user_groups
CREATE POLICY "Users can view user group member profiles"
ON public.profiles FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_group_members ugm1
    JOIN public.user_group_members ugm2 ON ugm1.group_id = ugm2.group_id
    WHERE ugm1.user_id = auth.uid()
      AND ugm2.user_id = profiles.user_id
  )
);

-- Users can view profiles of shared trip participants
CREATE POLICY "Users can view shared trip participant profiles"
ON public.profiles FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.shared_trip_participants stp1
    JOIN public.shared_trip_participants stp2
      ON stp1.shared_group_id = stp2.shared_group_id
    WHERE stp1.representative_user_id = auth.uid()
      AND stp2.representative_user_id = profiles.user_id
      AND stp1.is_active = true
      AND stp2.is_active = true
  )
);
