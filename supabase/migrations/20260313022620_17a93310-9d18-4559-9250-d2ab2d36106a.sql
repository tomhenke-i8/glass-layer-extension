
ALTER TABLE public.user_preferences 
ADD COLUMN IF NOT EXISTS onboarding_progress jsonb NOT NULL DEFAULT '{
  "welcome_done": false,
  "role_selected": false,
  "extension_installed": false,
  "first_task_run": false,
  "connectors_linked": false,
  "brand_imported": false
}'::jsonb;
