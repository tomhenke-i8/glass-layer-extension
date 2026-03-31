/**
 * External Task Manifest — Contract for integrating tools from external projects.
 *
 * External projects (Executive Hub, SiteElev8, etc.) expose tools that Glass AI
 * registers as preconfigured tasks. Glass AI doesn't rebuild the tool — it routes
 * to the external app, passing context via URL params or postMessage.
 *
 * Architecture:
 *   Glass AI (Brain/Orchestrator) → External App (Specialized Tool)
 *   Glass AI handles: discovery, intake, chaining, CRM sync
 *   External App handles: domain-specific UI, processing, output generation
 */

export interface ExternalTaskManifest {
  /** Unique task ID — matches Glass AI task library */
  id: string;
  /** Display name in Glass AI */
  label: string;
  /** Icon name from lucide-react */
  icon: string;
  /** One-line description */
  description: string;
  /** Category for task library grouping */
  category: string;
  /** Which personas can see this task */
  personas: "personal" | "professional" | "both";
  /** Premium-gated */
  premium?: boolean;
  /** Badge for discovery */
  badge?: "new" | "popular" | "staff-pick";
  /** Admin gating — set false to hide from users without removing the manifest */
  enabled?: boolean;
  /** Reason shown in admin UI when disabled */
  disabledReason?: string;

  /** ─── Integration Config ─── */
  integration: {
    /** Source project identifier */
    sourceProject: string;
    /** Full URL to the tool (opened in iframe or new tab) */
    toolUrl: string;
    /** How to launch: iframe within Glass AI, or new tab */
    launchMode: "iframe" | "tab" | "embedded";
    /** URL params to pass from Glass AI context */
    contextParams?: string[];
    /** Whether the tool posts results back via postMessage */
    returnsOutput?: boolean;
    /** Output format the tool sends back */
    outputFormat?: "markdown" | "json" | "pdf_url" | "html";
  };

  /** ─── Input Contract ─── */
  inputs: {
    /** Required fields the user must provide before launch */
    required: Array<{
      key: string;
      label: string;
      placeholder: string;
      type: "text" | "url" | "textarea" | "select";
      options?: string[]; // for select type
    }>;
    /** Optional context fields */
    optional?: Array<{
      key: string;
      label: string;
      placeholder: string;
      type: "text" | "url" | "textarea";
    }>;
  };

  /** ─── Output Contract ─── */
  outputs: {
    /** What the tool produces */
    deliverables: string[];
    /** Can the output be chained to another task? */
    chainable: boolean;
    /** Suggested follow-up task IDs */
    suggestedNextTasks?: string[];
  };

  /** ─── Detailed Info (for info modals) ─── */
  details?: {
    summary?: string;
    howItWorks?: string;
    features?: Array<{ name: string; detail: string }>;
    useCases?: string[];
    proTips?: string[];
  };
}

// ═══════════════════════════════════════════════════════════════
// REGISTERED EXTERNAL TASKS
// ═══════════════════════════════════════════════════════════════

const EXEC_HUB_BASE = "https://innov8.healthcare/broker-tools";

export const EXTERNAL_TASKS: ExternalTaskManifest[] = [
  // ─── Productivity ───
  {
    id: "ext-report-studio",
    label: "Executive Report Generator",
    icon: "FileSpreadsheet",
    description: "One-click premium reports with AI — branded, polished, client-ready.",
    category: "Productivity",
    personas: "professional",
    premium: true,
    badge: "popular",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: `${EXEC_HUB_BASE}#report-studio`,
      launchMode: "tab",
      contextParams: ["brandName", "clientName"],
      returnsOutput: true,
      outputFormat: "pdf_url",
    },
    inputs: {
      required: [
        { key: "reportType", label: "Report type", placeholder: "e.g. Market analysis, renewal presentation, benchmarking", type: "text" },
        { key: "clientName", label: "Client / company name", placeholder: "Who is this report for?", type: "text" },
      ],
      optional: [
        { key: "dataUrl", label: "Data source URL or file", placeholder: "Link to data or upload", type: "url" },
        { key: "notes", label: "Additional context", placeholder: "Key points to include", type: "textarea" },
      ],
    },
    outputs: {
      deliverables: ["Branded PDF report", "Executive summary", "Charts & visualizations"],
      chainable: true,
      suggestedNextTasks: ["ext-pitch-deck", "ext-distribution"],
    },
    details: {
      summary: "Generate polished, branded PDF reports from your data in seconds. Combines AI analysis with your branding for executive-ready deliverables.",
      howItWorks: "Upload data or describe what you need. The AI generates executive summaries, charts, and recommendations. Every report is automatically branded with your logo, colors, and contact info.",
      features: [
        { name: "AI-generated executive summaries", detail: "The AI reads your data and writes a concise, professional narrative for C-suite audiences." },
        { name: "Auto-branded headers & footers", detail: "Every report pulls your logo, company name, and colors automatically." },
        { name: "Multi-section composed reports", detail: "Combine multiple analysis sections into a single cohesive report." },
        { name: "One-click PDF export", detail: "Professional formatting with embedded charts, tables, and branded cover pages." },
      ],
      useCases: [
        "Creating a polished client presentation in under 5 minutes",
        "Generating benchmarking reports comparing a prospect to industry averages",
        "Building compliance summary reports for stakeholder review",
      ],
    },
  },
  {
    id: "ext-consultant-insights",
    label: "Research Synthesis Brief",
    icon: "Search",
    description: "AI-powered research synthesis — query across dozens of documents for cited answers.",
    category: "Research",
    personas: "professional",
    premium: true,
    badge: "new",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: `${EXEC_HUB_BASE}#consultant-insights`,
      launchMode: "tab",
      returnsOutput: true,
      outputFormat: "markdown",
    },
    inputs: {
      required: [
        { key: "query", label: "Research question", placeholder: "What do you want to understand?", type: "textarea" },
      ],
      optional: [
        { key: "sources", label: "Specific sources to focus on", placeholder: "e.g. Industry reports, competitor analysis", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Synthesized research brief", "Cited sources", "Key findings summary"],
      chainable: true,
      suggestedNextTasks: ["ext-pitch-deck", "ext-report-studio"],
    },
    details: {
      summary: "Query your uploaded research library with AI. Get cited, synthesized answers across multiple documents.",
      features: [
        { name: "Semantic search across all research", detail: "Ask questions in plain English — the AI uses semantic similarity, not just keyword matching." },
        { name: "AI-synthesized answers with citations", detail: "Answers pull from multiple sources with inline citations." },
      ],
    },
  },
  {
    id: "ext-pitch-deck",
    label: "Instant Pitch Deck",
    icon: "Presentation",
    description: "Data to deck in 30 seconds — AI turns your talking points into polished slides.",
    category: "Productivity",
    personas: "professional",
    premium: true,
    badge: "popular",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: `${EXEC_HUB_BASE}#pitch`,
      launchMode: "tab",
      contextParams: ["brandName", "topic"],
      returnsOutput: true,
      outputFormat: "pdf_url",
    },
    inputs: {
      required: [
        { key: "topic", label: "What's the pitch about?", placeholder: "e.g. Q4 strategy review, new product launch", type: "text" },
        { key: "keyPoints", label: "Key talking points", placeholder: "Bullet points or raw notes", type: "textarea" },
      ],
      optional: [
        { key: "audience", label: "Who is the audience?", placeholder: "e.g. Board of directors, prospects, team", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Branded slide deck (PDF)", "Speaker notes", "Data-backed slides"],
      chainable: true,
      suggestedNextTasks: ["ext-report-studio", "email-followup"],
    },
    details: {
      summary: "Turn raw notes and talking points into a structured, branded pitch deck instantly.",
      features: [
        { name: "AI-generated slide content", detail: "Describe your pitch in plain language; AI creates slides with headlines, bullets, and data callouts." },
        { name: "Multiple templates", detail: "Pre-designed templates for prospecting, renewals, comparisons, and education." },
        { name: "One-click PDF export", detail: "Export your finished deck as a branded PDF." },
      ],
    },
  },
  {
    id: "ext-trends",
    label: "Market Trend Analysis",
    icon: "TrendingUp",
    description: "AI-powered market and industry trend analysis with data-backed insights.",
    category: "Research",
    personas: "professional",
    badge: "new",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: "https://innov8.healthcare/trends",
      launchMode: "tab",
      returnsOutput: true,
      outputFormat: "markdown",
    },
    inputs: {
      required: [
        { key: "industry", label: "Industry or market", placeholder: "e.g. SaaS, healthcare, fintech", type: "text" },
      ],
      optional: [
        { key: "focus", label: "Specific trends to explore", placeholder: "e.g. AI adoption, pricing shifts", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Trend analysis report", "Data visualizations", "Strategic recommendations"],
      chainable: true,
      suggestedNextTasks: ["ext-report-studio", "ext-pitch-deck"],
    },
  },

  // ─── Communication & Marketing ───
  {
    id: "ext-calls",
    label: "AI Call Notes & Action Items",
    icon: "Phone",
    description: "Record or paste call transcripts → get instant summaries, action items, and CRM notes.",
    category: "Productivity",
    personas: "professional",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: `${EXEC_HUB_BASE}#calls`,
      launchMode: "tab",
      returnsOutput: true,
      outputFormat: "markdown",
    },
    inputs: {
      required: [
        { key: "callContext", label: "Who was the call with?", placeholder: "e.g. Client name, prospect company", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Call summary", "Action items", "CRM-ready notes"],
      chainable: true,
      suggestedNextTasks: ["email-followup", "ext-report-studio"],
    },
  },
  {
    id: "ext-meeting-notes",
    label: "AI Meeting Summaries",
    icon: "Video",
    description: "AI-powered meeting summaries with action items, decisions, and follow-ups.",
    category: "Productivity",
    personas: "professional",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: "https://innov8.healthcare/meeting-summaries",
      launchMode: "tab",
      returnsOutput: true,
      outputFormat: "markdown",
    },
    inputs: {
      required: [
        { key: "meetingTopic", label: "Meeting topic", placeholder: "What was the meeting about?", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Meeting summary", "Action items", "Decision log"],
      chainable: true,
      suggestedNextTasks: ["ext-calls", "email-followup"],
    },
  },
  {
    id: "ext-growth-hub",
    label: "Marketing Automation Plan",
    icon: "Megaphone",
    description: "Omnichannel marketing automation — plan, schedule, and execute campaigns.",
    category: "Marketing",
    personas: "professional",
    premium: true,
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: "https://innov8.healthcare/growth-hub",
      launchMode: "tab",
      returnsOutput: true,
      outputFormat: "markdown",
    },
    inputs: {
      required: [
        { key: "goal", label: "Marketing goal", placeholder: "e.g. Generate 50 leads, launch product awareness", type: "text" },
        { key: "channels", label: "Channels", placeholder: "e.g. Email, LinkedIn, content", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Marketing plan", "Content calendar", "Campaign templates"],
      chainable: true,
      suggestedNextTasks: ["ext-voice", "ext-distribution"],
    },
  },
  {
    id: "ext-voice",
    label: "Social Content Queue",
    icon: "Mic",
    description: "LinkedIn & social post queue — draft, schedule, and track engagement.",
    category: "Marketing",
    personas: "professional",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: `${EXEC_HUB_BASE}#voice`,
      launchMode: "tab",
      returnsOutput: false,
    },
    inputs: {
      required: [
        { key: "platform", label: "Platform", placeholder: "e.g. LinkedIn, X, Instagram", type: "text" },
        { key: "topic", label: "Content topic", placeholder: "What should the posts be about?", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Drafted social posts", "Scheduled queue", "Engagement tracking"],
      chainable: true,
      suggestedNextTasks: ["ext-growth-hub", "ext-testimonials"],
    },
  },
  {
    id: "ext-testimonials",
    label: "Testimonial Reel Creator",
    icon: "Video",
    description: "Collect and compile video testimonials into shareable reels.",
    category: "Marketing",
    personas: "professional",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: `${EXEC_HUB_BASE}#testimonials`,
      launchMode: "tab",
      returnsOutput: false,
    },
    inputs: {
      required: [
        { key: "clientName", label: "Who gave the testimonial?", placeholder: "Client or customer name", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Video testimonial reel", "Text excerpts", "Shareable links"],
      chainable: true,
      suggestedNextTasks: ["ext-voice", "ext-distribution"],
    },
  },
  {
    id: "ext-touchpoints",
    label: "Relationship Nurture Sequence",
    icon: "Heart",
    description: "Automated relationship marketing — touchpoints that keep you top of mind.",
    category: "Marketing",
    personas: "professional",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: `${EXEC_HUB_BASE}#touchpoints`,
      launchMode: "tab",
      returnsOutput: false,
    },
    inputs: {
      required: [
        { key: "audience", label: "Who are you nurturing?", placeholder: "e.g. Existing clients, warm leads", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Touchpoint schedule", "Content templates", "Automated sequences"],
      chainable: true,
      suggestedNextTasks: ["ext-growth-hub", "email-followup"],
    },
  },
  {
    id: "ext-distribution",
    label: "Branded Newsletter Generator",
    icon: "Send",
    description: "Create and send branded newsfeeds and newsletters to your audience.",
    category: "Marketing",
    personas: "professional",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: `${EXEC_HUB_BASE}#distribution`,
      launchMode: "tab",
      returnsOutput: false,
    },
    inputs: {
      required: [
        { key: "topic", label: "Newsletter topic", placeholder: "What's the focus?", type: "text" },
        { key: "audience", label: "Audience", placeholder: "Who receives this?", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Branded newsletter", "Distribution list management", "Engagement tracking"],
      chainable: true,
      suggestedNextTasks: ["ext-voice", "ext-touchpoints"],
    },
  },

  // ─── Tools & Utilities ───
  {
    id: "ext-surveys",
    label: "Smart Survey Builder",
    icon: "ClipboardList",
    description: "Client & employee survey builder — create, distribute, and analyze responses.",
    category: "Productivity",
    personas: "both",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: "https://innov8.healthcare/survey-studio",
      launchMode: "tab",
      returnsOutput: true,
      outputFormat: "json",
    },
    inputs: {
      required: [
        { key: "surveyGoal", label: "Survey purpose", placeholder: "e.g. Client satisfaction, employee engagement", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Survey form", "Response analytics", "Summary report"],
      chainable: true,
      suggestedNextTasks: ["ext-report-studio"],
    },
  },
  {
    id: "ext-pdf-forms",
    label: "Smart Form Builder",
    icon: "FileText",
    description: "Build fillable PDF forms with drag-and-drop — no design skills needed.",
    category: "Productivity",
    personas: "both",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: "https://innov8.healthcare/pdf-form-builder",
      launchMode: "tab",
      returnsOutput: true,
      outputFormat: "pdf_url",
    },
    inputs: {
      required: [
        { key: "formType", label: "Form type", placeholder: "e.g. Application, intake form, checklist", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Fillable PDF form", "Form template", "Submission tracking"],
      chainable: false,
    },
  },
  {
    id: "ext-graphics",
    label: "Brand Asset Generator",
    icon: "Palette",
    description: "AI image enhancement and brand asset generation.",
    category: "Creative",
    personas: "both",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: `${EXEC_HUB_BASE}#graphic-alchemy`,
      launchMode: "tab",
      returnsOutput: false,
    },
    inputs: {
      required: [
        { key: "assetType", label: "What do you need?", placeholder: "e.g. Logo variation, social banner, presentation graphic", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Enhanced images", "Brand assets", "Social graphics"],
      chainable: true,
      suggestedNextTasks: ["ext-voice", "ext-pitch-deck"],
    },
  },
  {
    id: "ext-glass-tours",
    label: "Guided Tour Builder",
    icon: "Eye",
    description: "Create interactive guided tours for your websites and portals.",
    category: "Productivity",
    personas: "professional",
    badge: "new",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: `${EXEC_HUB_BASE}#glass-tours`,
      launchMode: "tab",
      returnsOutput: false,
    },
    inputs: {
      required: [
        { key: "siteUrl", label: "Website URL", placeholder: "https://your-site.com", type: "url" },
      ],
      optional: [
        { key: "tourGoal", label: "Tour purpose", placeholder: "e.g. Onboarding, feature demo, sales walkthrough", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Interactive tour", "Embeddable tour widget", "Tour analytics"],
      chainable: true,
      suggestedNextTasks: ["website-audit-review"],
    },
  },
  {
    id: "ext-service-shield",
    label: "AI Support Deflector",
    icon: "Shield",
    description: "AI-powered service deflection — resolve common questions before they become tickets.",
    category: "Productivity",
    personas: "professional",
    badge: "new",
    integration: {
      sourceProject: "Innov8 Executive Hub",
      toolUrl: `${EXEC_HUB_BASE}#service-shield`,
      launchMode: "tab",
      returnsOutput: false,
    },
    inputs: {
      required: [
        { key: "businessType", label: "Business type", placeholder: "e.g. SaaS, consulting, e-commerce", type: "text" },
      ],
      optional: [
        { key: "commonQuestions", label: "Top support questions", placeholder: "List your most frequent customer questions", type: "textarea" },
      ],
    },
    outputs: {
      deliverables: ["FAQ knowledge base", "Auto-response templates", "Deflection analytics"],
      chainable: false,
    },
  },

  // ─── SiteElev8 — Website Audit & Marketing Intelligence ───
  {
    id: "ext-siteelev8-audit",
    label: "Website Audit & Marketing Scan",
    icon: "Globe",
    description: "Full UX + marketing audit with revenue impact scores, letter grades, and AI-generated fix proposals — in 60 seconds.",
    category: "Marketing",
    personas: "professional",
    premium: true,
    badge: "staff-pick",
    integration: {
      sourceProject: "SiteElev8",
      toolUrl: "https://siteelev8.com",
      launchMode: "tab",
      contextParams: ["url"],
      returnsOutput: true,
      outputFormat: "markdown",
    },
    inputs: {
      required: [
        { key: "url", label: "Website URL", placeholder: "https://example.com", type: "url" },
      ],
      optional: [
        { key: "competitorUrl", label: "Competitor URL", placeholder: "https://competitor.com", type: "url" },
        { key: "industry", label: "Industry", placeholder: "e.g. SaaS, healthcare, e-commerce", type: "text" },
      ],
    },
    outputs: {
      deliverables: [
        "Letter-grade scorecard (A–F)",
        "Revenue impact estimate ($X/mo lost)",
        "Before/After hero preview",
        "Google PageSpeed real data",
        "Tech stack detection",
        "Industry benchmarking",
        "Brand strategy breakdown",
        "Instant client proposal (printable PDF)",
        "Competitor side-by-side comparison",
      ],
      chainable: true,
      suggestedNextTasks: ["brand-strategy-generator", "ext-report-studio", "ext-pitch-deck"],
    },
    details: {
      summary: "Enterprise-grade website audit that used to cost $10K+, delivered free in 60 seconds. Combines technical UX analysis with marketing effectiveness scoring.",
      howItWorks: "Enter any URL → SiteElev8 crawls up to 200 pages, runs AI analysis across performance, accessibility, SEO, UX, and content quality, then layers on marketing effectiveness scoring with brand strategy and competitive positioning.",
      features: [
        { name: "Revenue Impact Estimator", detail: "Quantifies UX/SEO issues into estimated monthly dollar losses using industry conversion benchmarks." },
        { name: "Letter Grade Scorecard", detail: "Visual A–F grade with color-coded scores, key stats, and weakest categories — perfect for sharing with prospects." },
        { name: "Before/After Preview", detail: "AI rewrites the hero section with improved copy, shown side-by-side with the original." },
        { name: "Google PageSpeed Real Data", detail: "Pulls actual Core Web Vitals from the Chrome UX Report — real field data, not estimates." },
        { name: "Tech Stack Detection", detail: "Pattern-based detection of 20+ technologies (WordPress, React, GA, Shopify, etc.)." },
        { name: "Industry Benchmarking", detail: "Compares scores against SaaS, e-commerce, and content industry averages." },
        { name: "Brand Strategy Breakdown", detail: "AI evaluates messaging clarity, audience targeting, content pillars, and viral hooks." },
        { name: "Instant Proposal Generator", detail: "One-click generates a phased improvement proposal with estimated hours and expected impact — printable as a client-ready PDF." },
        { name: "Competitor Comparison", detail: "Side-by-side scorecard comparing UX, performance, content, and marketing effectiveness against competitors." },
      ],
      useCases: [
        "Agency pitching a prospect: run the audit, share the scorecard, close the deal",
        "Small business owner diagnosing why their site isn't converting",
        "Marketing team benchmarking against competitors before a rebrand",
        "Freelancer building a proposal for a web redesign project",
      ],
      proTips: [
        "Add a competitor URL for an instant side-by-side comparison that makes your proposal irresistible",
        "The Revenue Impact Estimator turns abstract findings into dollar signs — lead with this in client meetings",
        "Use the Before/After Preview as the hero slide in your pitch deck",
      ],
    },
  },

  // ─── External Apps ───
  {
    id: "ext-studio-gateway",
    label: "Presentation Studio",
    icon: "Layers",
    description: "Create, manage & deliver presentations and artifacts with a full studio.",
    category: "Productivity",
    personas: "professional",
    premium: true,
    integration: {
      sourceProject: "Innov8 Studio Gateway",
      toolUrl: "https://innov8.healthcare/studio",
      launchMode: "tab",
      returnsOutput: false,
    },
    inputs: {
      required: [
        { key: "projectName", label: "Project name", placeholder: "Name for this presentation", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Interactive presentation", "Exported PDF/slides", "Shareable link"],
      chainable: true,
      suggestedNextTasks: ["ext-pitch-deck"],
    },
  },
  {
    id: "ext-portalhub",
    label: "AI Research Portal",
    icon: "BookOpen",
    description: "AI-powered research and smart reading portal for deep knowledge work.",
    category: "Research",
    personas: "professional",
    premium: true,
    integration: {
      sourceProject: "PortalHub.AI",
      toolUrl: "https://innov8.healthcare/portalhub",
      launchMode: "tab",
      returnsOutput: false,
    },
    inputs: {
      required: [
        { key: "researchTopic", label: "Research topic", placeholder: "What are you researching?", type: "text" },
      ],
    },
    outputs: {
      deliverables: ["Curated research feed", "AI summaries", "Saved highlights"],
      chainable: true,
      suggestedNextTasks: ["ext-consultant-insights", "ext-report-studio"],
    },
  },
];

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/** Get all enabled external tasks (respects gating) */
export function getExternalTasks(): ExternalTaskManifest[] {
  return EXTERNAL_TASKS.filter(t => t.enabled !== false);
}

/** Get ALL external tasks including disabled (for admin views) */
export function getAllExternalTasks(): ExternalTaskManifest[] {
  return EXTERNAL_TASKS;
}

/** Toggle a task's enabled state at runtime */
export function setExternalTaskEnabled(id: string, enabled: boolean, reason?: string) {
  const task = EXTERNAL_TASKS.find(t => t.id === id);
  if (task) {
    task.enabled = enabled;
    task.disabledReason = reason;
  }
}

/** Find an external task by ID */
export function getExternalTaskById(id: string): ExternalTaskManifest | undefined {
  return EXTERNAL_TASKS.find(t => t.id === id);
}

/** Build the launch URL with context params */
export function buildLaunchUrl(task: ExternalTaskManifest, inputValues: Record<string, string>): string {
  const url = new URL(task.integration.toolUrl);
  if (task.integration.contextParams) {
    task.integration.contextParams.forEach(param => {
      if (inputValues[param]) {
        url.searchParams.set(param, inputValues[param]);
      }
    });
  }
  return url.toString();
}

/** Convert external tasks to UnifiedTask format for the task library (only enabled) */
export function externalTasksAsUnified() {
  return getExternalTasks().map(ext => ({
    id: ext.id,
    label: ext.label,
    icon: ext.icon,
    prompt: `[External Tool] ${ext.description}`,
    category: ext.category,
    description: ext.description,
    capabilities: ext.outputs.deliverables,
    personas: ext.personas,
    premium: ext.premium,
    badge: ext.badge,
    /** Flag to identify external tasks */
    _external: true as const,
    _externalConfig: ext.integration,
  }));
}
