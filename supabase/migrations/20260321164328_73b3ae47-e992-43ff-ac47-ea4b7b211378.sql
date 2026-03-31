
-- Strategy contexts table for reusable persona/project contexts
CREATE TABLE public.strategy_contexts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  context_text TEXT NOT NULL DEFAULT '',
  file_paths TEXT[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.strategy_contexts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own strategy contexts"
  ON public.strategy_contexts FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Updated at trigger
CREATE TRIGGER update_strategy_contexts_updated_at
  BEFORE UPDATE ON public.strategy_contexts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket for context file uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('context-files', 'context-files', false);

-- Storage RLS: users can manage files in their own folder
CREATE POLICY "Users can upload context files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'context-files' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can read own context files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'context-files' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can delete own context files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'context-files' AND (storage.foldername(name))[1] = auth.uid()::text);
