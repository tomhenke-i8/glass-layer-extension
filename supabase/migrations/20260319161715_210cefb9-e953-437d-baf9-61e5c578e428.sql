
-- Unified projects table - the lifecycle container for tributes, events, campaigns, etc.
CREATE TABLE public.projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  project_type TEXT NOT NULL DEFAULT 'tribute', -- tribute, event, survey, outreach, custom
  status TEXT NOT NULL DEFAULT 'draft', -- draft, active, paused, completed, archived
  cover_image_url TEXT,
  theme_config JSONB DEFAULT '{}',
  settings JSONB DEFAULT '{}', -- type-specific settings (sharing_enabled, reminder_interval, etc.)
  questions JSONB DEFAULT '[]', -- survey/contribution questions
  invite_message TEXT,
  invite_subject TEXT,
  due_date TIMESTAMPTZ,
  launched_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  participant_count INT NOT NULL DEFAULT 0,
  response_count INT NOT NULL DEFAULT 0,
  share_slug TEXT UNIQUE,
  allow_peer_sharing BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Participants in a project (invitees, contributors, recipients)
CREATE TABLE public.project_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- null if not a platform user yet
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'contributor', -- owner, contributor, viewer, recipient
  status TEXT NOT NULL DEFAULT 'invited', -- invited, active, completed, declined, removed
  invited_at TIMESTAMPTZ DEFAULT now(),
  responded_at TIMESTAMPTZ,
  last_activity_at TIMESTAMPTZ,
  contribution_data JSONB DEFAULT '{}', -- answers, uploads, free-form content
  metadata JSONB DEFAULT '{}',
  reminder_count INT NOT NULL DEFAULT 0,
  last_reminded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Messages within a project (owner↔participant, group, system)
CREATE TABLE public.project_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_name TEXT,
  recipient_id UUID REFERENCES public.project_participants(id) ON DELETE SET NULL, -- null = group message
  channel TEXT NOT NULL DEFAULT 'in_app', -- in_app, email, sms
  message_type TEXT NOT NULL DEFAULT 'message', -- message, reminder, system, announcement
  subject TEXT,
  body TEXT NOT NULL,
  sent_at TIMESTAMPTZ DEFAULT now(),
  read_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_projects_user_id ON public.projects(user_id);
CREATE INDEX idx_projects_status ON public.projects(status);
CREATE INDEX idx_projects_share_slug ON public.projects(share_slug);
CREATE INDEX idx_project_participants_project_id ON public.project_participants(project_id);
CREATE INDEX idx_project_participants_email ON public.project_participants(email);
CREATE INDEX idx_project_participants_user_id ON public.project_participants(user_id);
CREATE INDEX idx_project_messages_project_id ON public.project_messages(project_id);

-- Enable RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for projects
CREATE POLICY "Users can view own projects" ON public.projects FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can create projects" ON public.projects FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own projects" ON public.projects FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can delete own projects" ON public.projects FOR DELETE TO authenticated USING (user_id = auth.uid());

-- RLS Policies for project_participants
CREATE POLICY "Project owners can manage participants" ON public.project_participants FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND user_id = auth.uid())
);
CREATE POLICY "Participants can view own record" ON public.project_participants FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Participants can update own contribution" ON public.project_participants FOR UPDATE TO authenticated USING (user_id = auth.uid());

-- RLS Policies for project_messages
CREATE POLICY "Project owners can manage messages" ON public.project_messages FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND user_id = auth.uid())
);
CREATE POLICY "Participants can view project messages" ON public.project_messages FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.project_participants WHERE project_id = project_messages.project_id AND user_id = auth.uid())
);

-- Update trigger
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_project_participants_updated_at BEFORE UPDATE ON public.project_participants FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable realtime for participant activity
ALTER PUBLICATION supabase_realtime ADD TABLE public.project_participants;
ALTER PUBLICATION supabase_realtime ADD TABLE public.project_messages;
