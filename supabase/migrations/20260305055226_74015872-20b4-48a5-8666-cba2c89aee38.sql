-- Task templates seed library for hybrid AI intelligence
CREATE TABLE public.task_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL DEFAULT 'general',
  subcategory text,
  title text NOT NULL,
  description text NOT NULL,
  offer_copy text NOT NULL,
  trigger_type text NOT NULL DEFAULT 'contextual',
  trigger_patterns jsonb NOT NULL DEFAULT '[]'::jsonb,
  action_schema jsonb NOT NULL DEFAULT '{}'::jsonb,
  confidence_threshold numeric NOT NULL DEFAULT 0.7,
  suggestion_type text NOT NULL DEFAULT 'suggest_tools',
  is_system boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  usage_count integer NOT NULL DEFAULT 0,
  success_rate numeric,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS: system templates readable by all authenticated users
ALTER TABLE public.task_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read active templates"
  ON public.task_templates FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Seed with starter templates
INSERT INTO public.task_templates (category, subcategory, title, description, offer_copy, trigger_type, trigger_patterns, suggestion_type) VALUES
-- Tool Suggestions
('tools', 'file-conversion', 'Safer file converter', 'Detects use of sketchy file conversion sites', '"I noticed you''re converting files on a site with ads and trackers — want me to find a safer, faster alternative?"', 'domain', '["convertio.co","zamzar.com","smallpdf.com"]', 'suggest_tools'),
('tools', 'password-manager', 'Password manager recommendation', 'Detects manual password entry on multiple sites', '"You''ve typed passwords on 5 different sites today — a password manager could save you time and keep you safer."', 'behavioral', '["password","login","sign in"]', 'suggest_tools'),
('tools', 'screenshot-tool', 'Better screenshot tool', 'Detects use of basic screenshot methods', '"I see you''re using Print Screen — tools like ShareX or CleanShot can capture, annotate, and share in one step."', 'behavioral', '["screenshot","snipping"]', 'suggest_tools'),
('tools', 'email-client', 'Email productivity tool', 'Detects heavy webmail usage', '"You spend a lot of time in email — tools like Superhuman or Shortwave could cut that in half."', 'domain', '["mail.google.com","outlook.live.com"]', 'suggest_tools'),
('tools', 'note-taking', 'Connected note-taking', 'Detects scattered note-taking behavior', '"You''re taking notes across 3 different apps — want me to suggest one that connects everything?"', 'behavioral', '["notes","notepad","docs"]', 'suggest_tools'),

-- Efficiency Shortcuts
('shortcuts', 'keyboard', 'Keyboard shortcut discovery', 'Detects multi-click workflows with shortcut equivalents', '"You just took 6 clicks to do that — here''s a 2-click shortcut: Ctrl+Shift+T reopens closed tabs."', 'behavioral', '["click","navigate","menu"]', 'suggest_shortcuts'),
('shortcuts', 'bulk-actions', 'Bulk action available', 'Detects repetitive single-item operations', '"You''ve done this same action 8 times in a row — this app supports bulk selection. Want me to show you?"', 'behavioral', '["select","delete","move","archive"]', 'suggest_shortcuts'),
('shortcuts', 'search-instead', 'Use search instead of browsing', 'Detects manual navigation through menus', '"Instead of clicking through 4 menus, try Ctrl+K — most modern apps have a command palette."', 'behavioral', '["menu","navigation","sidebar"]', 'suggest_shortcuts'),
('shortcuts', 'autofill', 'Form autofill available', 'Detects manual form filling with known data', '"I already know your name, email, and phone — want me to fill this form for you?"', 'behavioral', '["form","input","field"]', 'suggest_shortcuts'),
('shortcuts', 'tab-management', 'Tab overload management', 'Detects excessive open tabs', '"You have 30+ tabs open — want me to group them by topic or suggest a tab manager?"', 'behavioral', '["tabs","browser"]', 'suggest_shortcuts'),

-- Money Saving
('savings', 'subscription-audit', 'Redundant subscription detected', 'Detects multiple subscriptions for similar services', '"That subscription renewed at $29/mo — I found the same thing for $12/mo."', 'domain', '["billing","subscription","payment"]', 'suggest_alternatives'),
('savings', 'free-alternative', 'Free alternative exists', 'Detects paid tool usage with free equivalent', '"You''re using the paid version of this — there''s a free open-source alternative that does the same thing."', 'domain', '[]', 'suggest_alternatives'),
('savings', 'price-comparison', 'Better price available', 'Detects shopping or purchasing behavior', '"Before you buy — I found this same item 23% cheaper on another site."', 'behavioral', '["cart","checkout","buy","purchase"]', 'suggest_alternatives'),
('savings', 'trial-expiring', 'Trial expiration warning', 'Detects upcoming trial-to-paid conversions', '"Your free trial for this service ends in 3 days — want me to remind you to cancel or find an alternative?"', 'behavioral', '["trial","upgrade","billing"]', 'suggest_alternatives'),
('savings', 'personal-tool', 'Build a personal tool', 'Detects repetitive manual workflows', '"You do this 3-step process every Monday — want me to create a personal shortcut for you?"', 'behavioral', '["repeat","routine","weekly"]', 'suggest_alternatives'),

-- Agent Deployment
('agents', 'follow-up-reminder', 'Follow-up commitment detected', 'Detects promises to contact someone later', '"I saw you said you''d email Sarah next week — want me to draft it and remind you?"', 'contextual', '["email","follow up","next week","reach out","get back to"]', 'suggest_agents'),
('agents', 'cold-outreach', 'Outreach tool offer', 'Detects research for outreach campaigns', '"You mentioned wanting a cold outreach tool — I can spin up a free campaign builder for you."', 'contextual', '["outreach","campaign","prospect","cold email"]', 'suggest_agents'),
('agents', 'meeting-prep', 'Meeting preparation', 'Detects calendar/meeting context', '"You have a meeting with Acme Corp in 2 hours — want me to pull together a briefing from your recent interactions?"', 'contextual', '["meeting","calendar","call","zoom"]', 'suggest_agents'),
('agents', 'expense-tracking', 'Auto-expense capture', 'Detects receipt or purchase confirmations', '"I spotted a receipt in your email — want me to log it to your expense tracker automatically?"', 'contextual', '["receipt","order confirmation","invoice","payment"]', 'suggest_agents'),
('agents', 'research-synthesis', 'Research synthesis', 'Detects extended research sessions', '"You''ve been researching this topic for 45 minutes across 12 tabs — want me to synthesize what you''ve found into a summary?"', 'behavioral', '["research","compare","review","article"]', 'suggest_agents'),
('agents', 'deadline-tracking', 'Deadline detected', 'Detects mentions of deadlines or due dates', '"I noticed a deadline mentioned on this page — want me to add it to your calendar and set a reminder?"', 'contextual', '["deadline","due date","expires","by friday","end of week"]', 'suggest_agents'),
('agents', 'competitor-monitoring', 'Competitor activity alert', 'Detects competitor website visits', '"You check this competitor''s site weekly — want me to monitor it and alert you when something changes?"', 'behavioral', '["competitor","pricing","features","changelog"]', 'suggest_agents'),
('agents', 'document-generation', 'Document auto-generation', 'Detects data gathering for document creation', '"It looks like you''re gathering info for a report — want me to draft it from what I''ve observed?"', 'contextual', '["report","document","proposal","summary"]', 'suggest_agents'),

-- Cross-product / Ecosystem
('ecosystem', 'innov8-workflow', 'Innov8 workflow trigger', 'Detects task that maps to an Innov8 tool', '"This task could be automated with an Innov8 workflow — want me to set it up?"', 'contextual', '["workflow","automate","process"]', 'suggest_agents'),
('ecosystem', 'team-delegation', 'Team delegation opportunity', 'Detects tasks suitable for delegation', '"This looks like a task your team could handle — want me to create an assignment in Virtual Team Builder?"', 'contextual', '["delegate","assign","team","handoff"]', 'suggest_agents'),

-- Healthcare / Insurance specific
('industry', 'insurance-quoting', 'Insurance quoting assistance', 'Detects insurance carrier portal navigation', '"I recognize this carrier portal — want me to guide you through the quoting workflow step by step?"', 'domain', '["*.anthem.com","*.unitedhealthcare.com","*.cigna.com","*.aetna.com"]', 'suggest_shortcuts'),
('industry', 'hipaa-warning', 'HIPAA data detected', 'Detects potential PHI on screen', '"I detected what looks like patient health information — HIPAA mode is active, no data will be captured."', 'contextual', '["patient","diagnosis","medication","medical record"]', 'suggest_shortcuts');
