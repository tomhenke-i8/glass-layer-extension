/**
 * Contextual Nudge Registry — Central config for all platform nudges.
 * 
 * Categories:
 *  - discovery: Feature the user hasn't found yet
 *  - escalation: "Want to automate/scale this?"
 *  - viral: Share/invite/remix moments
 *  - retention: Come back / streak / digest
 *  - monetize: Turn output into product/lead magnet
 *  - chain: Task chaining suggestions
 *  - agent: Agent automation nudges
 *  - personal: Personal-layer life nudges
 */

export type NudgeCategory = 
  | "discovery" | "escalation" | "viral" | "retention" 
  | "monetize" | "chain" | "agent" | "personal";

export type NudgeTrigger =
  | "empty_state" | "zero_results" | "first_use" | "post_action"
  | "milestone" | "idle_feature" | "post_creation" | "returning_user";

export type NudgePersona = "personal" | "professional" | "both";

export interface NudgeDefinition {
  id: string;
  trigger: NudgeTrigger;
  category: NudgeCategory;
  persona: NudgePersona;
  /** Which page/component this nudge appears on */
  surface: string;
  /** Main message */
  message: string;
  /** Optional subtitle/detail */
  detail?: string;
  /** CTA button label */
  actionLabel?: string;
  /** Route to navigate on CTA click */
  actionRoute?: string;
  /** Max times to show before permanently hiding */
  maxImpressions: number;
  /** Days to suppress after dismiss */
  dismissDays: number;
  /** Priority — higher = shown first when multiple match */
  priority: number;
  /** Icon name from lucide */
  icon?: string;
}

export const NUDGE_REGISTRY: NudgeDefinition[] = [
  // ── DISCOVERY ──────────────────────────────────────
  {
    id: "contacts-empty-import",
    trigger: "empty_state",
    category: "discovery",
    persona: "both",
    surface: "contacts",
    message: "Import your contacts from Gmail, Outlook, or your phone",
    detail: "They'll land in a staging area so your CRM stays clean — you choose what to keep.",
    actionLabel: "Import Contacts",
    actionRoute: "/contacts?tab=shadow",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 90,
    icon: "Upload",
  },
  {
    id: "contacts-search-miss",
    trigger: "zero_results",
    category: "discovery",
    persona: "both",
    surface: "contacts-search",
    message: "Not finding someone? Your imported contacts might have them",
    detail: "Search across all your email accounts — matches appear as suggestions.",
    actionLabel: "Search Shadow Pool",
    actionRoute: "/contacts?tab=shadow",
    maxImpressions: 3,
    dismissDays: 14,
    priority: 80,
    icon: "Search",
  },
  {
    id: "social-first-draft",
    trigger: "post_action",
    category: "discovery",
    persona: "professional",
    surface: "social-copilot",
    message: "Schedule this post? Connect your accounts to auto-publish",
    actionLabel: "Set Up Scheduling",
    maxImpressions: 2,
    dismissDays: 14,
    priority: 60,
    icon: "Calendar",
  },
  {
    id: "wellness-appointments",
    trigger: "first_use",
    category: "discovery",
    persona: "personal",
    surface: "wellness",
    message: "Your companion can track appointments and send reminders too",
    actionLabel: "Explore",
    maxImpressions: 2,
    dismissDays: 14,
    priority: 50,
    icon: "Stethoscope",
  },
  {
    id: "extension-first-capture",
    trigger: "post_action",
    category: "discovery",
    persona: "both",
    surface: "dashboard",
    message: "Your Second Brain just captured something — check what it learned",
    actionLabel: "View Captures",
    actionRoute: "/sessions",
    maxImpressions: 2,
    dismissDays: 7,
    priority: 70,
    icon: "Brain",
  },

  // ── AGENT ESCALATION ───────────────────────────────
  {
    id: "agent-automate-task",
    trigger: "post_action",
    category: "agent",
    persona: "professional",
    surface: "task-workspace-complete",
    message: "Want an agent to do this automatically next time?",
    detail: "Turn this into a one-click automation that runs on your schedule.",
    actionLabel: "Create Agent Task",
    actionRoute: "/agent",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 95,
    icon: "Bot",
  },
  {
    id: "agent-schedule-recurring",
    trigger: "milestone",
    category: "agent",
    persona: "professional",
    surface: "agent-history",
    message: "This agent has run 5+ times — put it on a schedule?",
    detail: "Automate recurring tasks so they just happen.",
    actionLabel: "Set Schedule",
    maxImpressions: 2,
    dismissDays: 14,
    priority: 85,
    icon: "Clock",
  },
  {
    id: "agent-batch-scale",
    trigger: "post_action",
    category: "agent",
    persona: "professional",
    surface: "agent-complete",
    message: "You did this for 1 — run it for all your clients?",
    detail: "Batch mode can process your entire list automatically.",
    actionLabel: "Try Batch Mode",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 90,
    icon: "Layers",
  },

  // ── TASK CHAINING ──────────────────────────────────
  {
    id: "chain-report-to-outreach",
    trigger: "post_action",
    category: "chain",
    persona: "professional",
    surface: "task-workspace-complete",
    message: "Great report! Want to email it to your prospect list?",
    detail: "Chain this into an outreach campaign — your report becomes the hook.",
    actionLabel: "Chain to Outreach",
    actionRoute: "/campaigns",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 88,
    icon: "Link",
  },
  {
    id: "chain-audit-to-lead-magnet",
    trigger: "post_action",
    category: "chain",
    persona: "professional",
    surface: "task-workspace-complete",
    message: "Turn this into a lead magnet for new clients?",
    detail: "Publish as a gated page — visitors sign up to see the full report.",
    actionLabel: "Create Lead Magnet",
    actionRoute: "/product-studio",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 85,
    icon: "Magnet",
  },
  {
    id: "chain-monitor-changes",
    trigger: "post_action",
    category: "chain",
    persona: "professional",
    surface: "task-workspace-complete",
    message: "Want alerts when this changes? Set up monitoring",
    detail: "Get notified automatically — or trigger a new report when things shift.",
    actionLabel: "Enable Monitoring",
    maxImpressions: 2,
    dismissDays: 14,
    priority: 75,
    icon: "Eye",
  },

  // ── SCALE / ESCALATION ─────────────────────────────
  {
    id: "scale-single-to-batch",
    trigger: "post_action",
    category: "escalation",
    persona: "professional",
    surface: "reports-complete",
    message: "You built this for 1 client — automate it for all of them?",
    detail: "Batch report generation creates personalized reports for every client.",
    actionLabel: "Generate for All",
    actionRoute: "/reports",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 92,
    icon: "Zap",
  },
  {
    id: "escalate-crm-to-campaign",
    trigger: "milestone",
    category: "escalation",
    persona: "professional",
    surface: "contacts",
    message: "You have 10+ contacts — ready to run an outreach campaign?",
    detail: "Turn your contact list into a multi-step email campaign.",
    actionLabel: "Start Campaign",
    actionRoute: "/campaigns",
    maxImpressions: 2,
    dismissDays: 14,
    priority: 80,
    icon: "Rocket",
  },

  // ── MONETIZE ───────────────────────────────────────
  {
    id: "monetize-report-as-product",
    trigger: "post_creation",
    category: "monetize",
    persona: "professional",
    surface: "reports-complete",
    message: "This report could be a product on your storefront",
    detail: "Sell it as a one-time purchase or subscription — we handle payments.",
    actionLabel: "List as Product",
    actionRoute: "/product-studio",
    maxImpressions: 2,
    dismissDays: 14,
    priority: 70,
    icon: "DollarSign",
  },
  {
    id: "monetize-workflow-to-marketplace",
    trigger: "milestone",
    category: "monetize",
    persona: "professional",
    surface: "agent-workflows",
    message: "Your workflow is performing well — publish it to the marketplace?",
    detail: "Other users can discover and remix your automation.",
    actionLabel: "Publish",
    actionRoute: "/marketplace",
    maxImpressions: 2,
    dismissDays: 14,
    priority: 65,
    icon: "Store",
  },

  // ── VIRAL / SHARING ────────────────────────────────
  {
    id: "viral-career-share",
    trigger: "post_creation",
    category: "viral",
    persona: "both",
    surface: "career-results",
    message: "Share this with someone — they'll get their own workspace to explore",
    detail: "Perfect for friends, family, or mentees starting their job search.",
    actionLabel: "Share",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 85,
    icon: "Share2",
  },
  {
    id: "viral-report-branded-page",
    trigger: "post_creation",
    category: "viral",
    persona: "professional",
    surface: "reports-complete",
    message: "Share as a branded page — recipients see your storefront",
    actionLabel: "Create Shared Page",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 80,
    icon: "Globe",
  },
  {
    id: "viral-deal-won-celebrate",
    trigger: "post_action",
    category: "viral",
    persona: "professional",
    surface: "deals",
    message: "Congratulations on the win! Share a case study?",
    actionLabel: "Create Case Study",
    maxImpressions: 2,
    dismissDays: 30,
    priority: 60,
    icon: "Trophy",
  },
  {
    id: "viral-remix-cta",
    trigger: "first_use",
    category: "viral",
    persona: "both",
    surface: "shared-page-view",
    message: "Like what you see? Remix this into your own workspace",
    actionLabel: "Remix It",
    actionRoute: "/auth",
    maxImpressions: 2,
    dismissDays: 7,
    priority: 95,
    icon: "Sparkles",
  },

  // ── RETENTION ──────────────────────────────────────
  {
    id: "retention-streak-whats-new",
    trigger: "returning_user",
    category: "retention",
    persona: "both",
    surface: "dashboard",
    message: "You're on a streak! Here's what's new this week",
    actionLabel: "See What's New",
    maxImpressions: 1,
    dismissDays: 7,
    priority: 40,
    icon: "Flame",
  },
  {
    id: "retention-digest-setup",
    trigger: "milestone",
    category: "retention",
    persona: "both",
    surface: "sessions",
    message: "You have 3+ archived sessions — want a daily email digest?",
    actionLabel: "Enable Digest",
    actionRoute: "/settings",
    maxImpressions: 2,
    dismissDays: 14,
    priority: 50,
    icon: "Mail",
  },

  // ── PERSONAL LAYER ─────────────────────────────────
  {
    id: "personal-event-invite",
    trigger: "post_creation",
    category: "personal",
    persona: "personal",
    surface: "projects",
    message: "Send invites for this? Text, email, or share a link",
    detail: "Your guests can RSVP and get reminders automatically.",
    actionLabel: "Send Invites",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 85,
    icon: "Send",
  },
  {
    id: "personal-tribute-share",
    trigger: "post_creation",
    category: "personal",
    persona: "personal",
    surface: "tribute",
    message: "Invite friends & family to contribute their memories",
    detail: "Each person gets their own space to add photos, stories, and messages.",
    actionLabel: "Invite Contributors",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 90,
    icon: "Heart",
  },
  {
    id: "personal-gift-reminder",
    trigger: "idle_feature",
    category: "personal",
    persona: "personal",
    surface: "dashboard-personal",
    message: "Any birthdays or anniversaries coming up? Let Glass help you plan",
    actionLabel: "Plan Something",
    maxImpressions: 2,
    dismissDays: 30,
    priority: 30,
    icon: "Gift",
  },
  {
    id: "personal-wellness-check",
    trigger: "idle_feature",
    category: "personal",
    persona: "personal",
    surface: "dashboard-personal",
    message: "Track a health journey? Glass can help organize appointments and records",
    actionLabel: "Start Journey",
    actionRoute: "/wellness",
    maxImpressions: 2,
    dismissDays: 30,
    priority: 25,
    icon: "Stethoscope",
  },
  {
    id: "personal-contact-consolidate",
    trigger: "empty_state",
    category: "personal",
    persona: "personal",
    surface: "contacts-personal",
    message: "Got contacts scattered across email and your phone? Bring them together",
    detail: "Import once — Glass keeps them organized and deduped.",
    actionLabel: "Import My Contacts",
    actionRoute: "/contacts?tab=shadow",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 85,
    icon: "Users",
  },
  {
    id: "personal-travel-plan",
    trigger: "post_action",
    category: "personal",
    persona: "personal",
    surface: "task-workspace-complete",
    message: "Planning a trip? Glass can research, compare, and build your itinerary",
    actionLabel: "Plan a Trip",
    maxImpressions: 2,
    dismissDays: 30,
    priority: 20,
    icon: "Plane",
  },

  // ── BUSINESS BUILDING (the "unheard of" nudges) ────
  {
    id: "biz-report-to-automated",
    trigger: "post_action",
    category: "escalation",
    persona: "professional",
    surface: "task-workspace-complete",
    message: "It looks like you're building a report for a client — automate this for all clients?",
    detail: "Set it once, and every client gets a personalized version automatically.",
    actionLabel: "Automate Reports",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 98,
    icon: "Zap",
  },
  {
    id: "biz-monitoring-trigger",
    trigger: "post_action",
    category: "escalation",
    persona: "professional",
    surface: "task-workspace-complete",
    message: "Want to monitor this client? Reports trigger automatically when things change",
    actionLabel: "Enable Monitoring",
    maxImpressions: 2,
    dismissDays: 7,
    priority: 96,
    icon: "Eye",
  },
  {
    id: "biz-lead-magnet-convert",
    trigger: "post_action",
    category: "monetize",
    persona: "professional",
    surface: "task-workspace-complete",
    message: "This could attract new clients — turn it into a lead magnet?",
    detail: "Visitors see a teaser, then sign up for the full report.",
    actionLabel: "Create Lead Magnet",
    actionRoute: "/product-studio",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 94,
    icon: "Magnet",
  },
  {
    id: "biz-email-prospect-list",
    trigger: "post_action",
    category: "chain",
    persona: "professional",
    surface: "task-workspace-complete",
    message: "Want to email this to your entire prospect list?",
    detail: "Launch a drip campaign with this as the opening hook.",
    actionLabel: "Start Campaign",
    actionRoute: "/campaigns",
    maxImpressions: 3,
    dismissDays: 7,
    priority: 93,
    icon: "Mail",
  },
  {
    id: "biz-end-to-end",
    trigger: "milestone",
    category: "escalation",
    persona: "professional",
    surface: "dashboard",
    message: "You're using multiple tools — want to build an end-to-end business workflow?",
    detail: "One-click(ish) business processes that would normally take weeks to set up.",
    actionLabel: "Explore Workflows",
    actionRoute: "/agent?tab=workflows",
    maxImpressions: 2,
    dismissDays: 14,
    priority: 75,
    icon: "Workflow",
  },
];

/** Get nudges for a specific surface and persona */
export function getNudgesForSurface(
  surface: string,
  persona: "personal" | "professional" | "openclaw"
): NudgeDefinition[] {
  const personaMatch = persona === "openclaw" ? "professional" : persona;
  return NUDGE_REGISTRY
    .filter(n => 
      n.surface === surface && 
      (n.persona === "both" || n.persona === personaMatch)
    )
    .sort((a, b) => b.priority - a.priority);
}
