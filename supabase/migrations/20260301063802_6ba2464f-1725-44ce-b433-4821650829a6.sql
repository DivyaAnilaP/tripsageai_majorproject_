
INSERT INTO storage.buckets (id, name, public)
VALUES ('destination-images', 'destination-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Anyone can view destination images"
ON storage.objects FOR SELECT
USING (bucket_id = 'destination-images');

CREATE POLICY "Service role can upload destination images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'destination-images');
