INSERT INTO storage.buckets (id, name, public)
VALUES ('sensitive-docs', 'sensitive-docs', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users can read sensitive docs"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'sensitive-docs');

CREATE POLICY "Authenticated users can upload sensitive docs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'sensitive-docs');