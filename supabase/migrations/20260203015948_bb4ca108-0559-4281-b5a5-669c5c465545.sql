-- Fix the RLS policy for group_notifications INSERT
-- The is_group_member function takes (_user_id, _group_id) but policy was passing (group_id, auth.uid())
-- We need to fix the parameter order

-- Drop the existing incorrect INSERT policy
DROP POLICY IF EXISTS "Group members can create notifications" ON public.group_notifications;

-- Create corrected INSERT policy with proper parameter order
CREATE POLICY "Group members can create notifications" 
ON public.group_notifications 
FOR INSERT 
WITH CHECK (
  is_group_member(auth.uid(), group_id) AND (sender_id = auth.uid())
);