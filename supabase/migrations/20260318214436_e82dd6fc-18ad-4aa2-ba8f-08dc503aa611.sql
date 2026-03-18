INSERT INTO storage.buckets (id, name, public) VALUES ('wellness-recordings', 'wellness-recordings', false) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users upload own recordings"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'wellness-recordings' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users read own recordings"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'wellness-recordings' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users delete own recordings"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'wellness-recordings' AND (storage.foldername(name))[1] = auth.uid()::text);