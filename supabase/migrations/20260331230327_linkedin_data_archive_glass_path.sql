-- LinkedIn: demo_ready vault row for account data archive (export contacts default path).
-- Extension filters: target_app=eq.LinkedIn & verified_status=eq.demo_ready

ALTER TABLE public.glass_paths ADD COLUMN IF NOT EXISTS target_app TEXT;

INSERT INTO public.glass_paths (
  domain,
  intent_name,
  labels,
  url_patterns,
  verified_status,
  steps,
  target_app,
  plan_text
)
SELECT
  'linkedin.com',
  'LinkedIn — Download account data (Data privacy → Download my data)',
  ARRAY[
    'linkedin',
    'data privacy',
    'download my data',
    'gdpr',
    'account archive',
    'export contacts',
    'full export',
    'mypreferences',
    'get a copy of your data'
  ],
  ARRAY['linkedin.com', 'www.linkedin.com'],
  'demo_ready',
  $json$[
    {
      "instruction": "Click your profile photo (Me) in the top bar, then choose Settings & privacy.",
      "selector": "[data-test-global-nav-me-menu-trigger], a[href*=\"mypreferences\" i]"
    },
    {
      "instruction": "In Settings, open Data privacy (sidebar or main list).",
      "selector": "a[href*=\"data-privacy\" i]"
    },
    {
      "instruction": "Open Get a copy of your data / Download my data.",
      "selector": "a[href*=\"download-my-data\" i]"
    },
    {
      "instruction": "Choose the full data archive if prompted, then Request archive or submit the download request.",
      "selector": "button[aria-label*=\"Request\" i], input[type=\"submit\"][value*=\"Request\" i], button[type=\"submit\"]"
    }
  ]$json$::jsonb,
  'LinkedIn',
  '**Goal:** Download your LinkedIn data (includes connections). **Action:** Me → Settings & privacy → Data privacy → Download my data → Request archive.'
WHERE NOT EXISTS (
  SELECT 1
  FROM public.glass_paths gp
  WHERE gp.domain = 'linkedin.com'
    AND gp.verified_status = 'demo_ready'
    AND gp.intent_name ILIKE '%Download account data%'
    AND gp.intent_name ILIKE '%Data privacy%'
);
