
-- Add persona and active_context to user_preferences
ALTER TABLE public.user_preferences 
  ADD COLUMN IF NOT EXISTS persona text NOT NULL DEFAULT 'personal',
  ADD COLUMN IF NOT EXISTS active_context text NOT NULL DEFAULT 'personal';

-- Add context column to contacts
ALTER TABLE public.contacts 
  ADD COLUMN IF NOT EXISTS context text NOT NULL DEFAULT 'work';

-- Add context column to behavioral_memory
ALTER TABLE public.behavioral_memory 
  ADD COLUMN IF NOT EXISTS context text NOT NULL DEFAULT 'work';

-- Add context column to coaching_sessions
ALTER TABLE public.coaching_sessions 
  ADD COLUMN IF NOT EXISTS context text NOT NULL DEFAULT 'work';
