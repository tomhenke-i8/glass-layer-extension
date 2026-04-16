-- Add satellite provenance columns to shared_memory
ALTER TABLE shared_memory
ADD COLUMN IF NOT EXISTS source_app text DEFAULT 'glass',
ADD COLUMN IF NOT EXISTS source_project_id text DEFAULT null,
ADD COLUMN IF NOT EXISTS source_artifact_id text DEFAULT null;

-- Dedup index: one record per source artifact per app per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_shared_memory_source_dedup
ON shared_memory (user_id, source_app, source_artifact_id)
WHERE source_artifact_id IS NOT NULL;