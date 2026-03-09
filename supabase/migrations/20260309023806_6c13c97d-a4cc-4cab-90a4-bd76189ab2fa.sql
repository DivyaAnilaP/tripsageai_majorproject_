-- Drop the overly permissive INSERT policy on destination-images bucket
DROP POLICY IF EXISTS "Service role can upload destination images" ON storage.objects;

-- Deny all direct uploads from anon and authenticated roles
CREATE POLICY "Deny direct uploads to destination-images"
ON storage.objects FOR INSERT
TO authenticated, anon
WITH CHECK (
  bucket_id != 'destination-images'
);