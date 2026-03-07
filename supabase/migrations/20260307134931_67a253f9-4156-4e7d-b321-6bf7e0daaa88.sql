
-- Enable pgvector if not already enabled
CREATE EXTENSION IF NOT EXISTS vector;

-- Entities table
CREATE TABLE public.entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('person', 'org', 'project', 'topic')),
  canonical_name TEXT NOT NULL,
  aliases TEXT[] DEFAULT '{}',
  attributes JSONB DEFAULT '{}',
  embedding vector(768),
  first_seen_at TIMESTAMPTZ DEFAULT now(),
  last_seen_at TIMESTAMPTZ DEFAULT now(),
  mention_count INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.entities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own entities" ON public.entities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own entities" ON public.entities FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own entities" ON public.entities FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own entities" ON public.entities FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Service role can manage entities" ON public.entities FOR ALL USING (true) WITH CHECK (true);

-- Relationships table
CREATE TABLE public.entity_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  from_entity_id UUID NOT NULL REFERENCES public.entities(id) ON DELETE CASCADE,
  to_entity_id UUID NOT NULL REFERENCES public.entities(id) ON DELETE CASCADE,
  relationship_type TEXT NOT NULL,
  strength NUMERIC DEFAULT 0.5 CHECK (strength >= 0 AND strength <= 1),
  context TEXT,
  first_observed_at TIMESTAMPTZ DEFAULT now(),
  last_observed_at TIMESTAMPTZ DEFAULT now(),
  observation_count INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, from_entity_id, to_entity_id, relationship_type)
);

ALTER TABLE public.entity_relationships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own relationships" ON public.entity_relationships FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own relationships" ON public.entity_relationships FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own relationships" ON public.entity_relationships FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own relationships" ON public.entity_relationships FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Service role can manage relationships" ON public.entity_relationships FOR ALL USING (true) WITH CHECK (true);

-- Memory-Entity junction table
CREATE TABLE public.memory_entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  memory_id UUID NOT NULL REFERENCES public.behavioral_memory(id) ON DELETE CASCADE,
  entity_id UUID NOT NULL REFERENCES public.entities(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'mentioned',
  confidence NUMERIC DEFAULT 0.8 CHECK (confidence >= 0 AND confidence <= 1),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(memory_id, entity_id)
);

ALTER TABLE public.memory_entities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own memory_entities" ON public.memory_entities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own memory_entities" ON public.memory_entities FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own memory_entities" ON public.memory_entities FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own memory_entities" ON public.memory_entities FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Service role can manage memory_entities" ON public.memory_entities FOR ALL USING (true) WITH CHECK (true);

-- Indexes
CREATE INDEX idx_entities_user_type ON public.entities(user_id, entity_type);
CREATE INDEX idx_entities_canonical ON public.entities(user_id, canonical_name);
CREATE INDEX idx_relationships_from ON public.entity_relationships(user_id, from_entity_id);
CREATE INDEX idx_relationships_to ON public.entity_relationships(user_id, to_entity_id);
CREATE INDEX idx_memory_entities_memory ON public.memory_entities(memory_id);
CREATE INDEX idx_memory_entities_entity ON public.memory_entities(entity_id);

-- Updated_at trigger for entities
CREATE TRIGGER update_entities_updated_at
  BEFORE UPDATE ON public.entities
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
