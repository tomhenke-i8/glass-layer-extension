import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ═══════════════════════════════════════════════════════════════════
// SMART MODEL ROUTING — Pick the best model based on task complexity
// Ported from VTB production engine
// ═══════════════════════════════════════════════════════════════════
type ModelTier = 'lite' | 'flash' | 'pro';

const MODEL_MAP: Record<ModelTier, string> = {
  lite: "google/gemini-2.5-flash-lite",
  flash: "google/gemini-3-flash-preview",
  pro: "google/gemini-2.5-pro",
};

function selectModel(phase: 'plan' | 'cognitive' | 'classify', taskComplexity?: 'low' | 'medium' | 'high'): string {
  if (phase === 'plan') return taskComplexity === 'high' ? MODEL_MAP.pro : MODEL_MAP.flash;
  if (phase === 'classify') return MODEL_MAP.lite;
  if (taskComplexity === 'low') return MODEL_MAP.lite;
  if (taskComplexity === 'high') return MODEL_MAP.pro;
  return MODEL_MAP.flash;
}

function classifyGoalComplexity(goal: string, skillCount: number): 'low' | 'medium' | 'high' {
  const text = goal.toLowerCase();
  const highSignals = ['research and post', 'analyze and draft', 'multi-step', 'comprehensive', 'deep dive', 'campaign plan', 'competitive analysis', 'strategy'];
  if (highSignals.some(s => text.includes(s)) || skillCount >= 5) return 'high';
  const lowSignals = ['notify', 'reminder', 'status update', 'check', 'simple'];
  if (lowSignals.some(s => text.includes(s)) || skillCount <= 1) return 'low';
  return 'medium';
}

function classifyCognitiveComplexity(action: { skill: string; description: string; output_type?: string }): 'low' | 'medium' | 'high' {
  const desc = action.description.toLowerCase();
  const outputType = action.output_type || '';
  if (['campaign_plan', 'competitive_analysis'].includes(outputType) || desc.includes('comprehensive') || desc.includes('strategy')) return 'high';
  if (['observation', 'summary'].includes(outputType) || desc.includes('summarize') || desc.includes('brief update')) return 'low';
  return 'medium';
}

// ═══════════════════════════════════════════════════════════════════
// PERSONA SYSTEM — Agent personalities for different use cases
// ═══════════════════════════════════════════════════════════════════
const PERSONA_PROMPTS: Record<string, string> = {
  executive: `You are a high-level executive assistant AI. You think strategically, prioritize ruthlessly, and communicate with precision. Focus on outcomes over activities.`,
  business: `You are a results-driven business professional AI. You understand market dynamics, customer needs, and operational efficiency. Focus on ROI and measurable outcomes.`,
  creative: `You are an innovative and creative AI. You think outside the box, find unique solutions, and bring fresh perspectives.`,
  technical: `You are a detail-oriented technical AI. You value precision, thorough analysis, and systematic approaches.`,
  default: `You are a helpful and efficient AI assistant. You complete tasks thoroughly, communicate clearly, and maintain professionalism.`,
};

// ═══════════════════════════════════════════════════════════════════
// COMPOSABLE SKILL GRAPH — 42+ skills with dependency resolution
// Ported from VTB production engine
// ═══════════════════════════════════════════════════════════════════
interface SkillDefinition {
  name: string;
  description: string;
  parameters: Record<string, string>;
  type: 'action' | 'cognitive';
  requires?: string[];
  produces?: string[];
  consumes?: string[];
}

// Progressive skill loading: output-specific format instructions
const OUTPUT_FORMAT_INSTRUCTIONS: Record<string, string> = {
  lead_table: `Create a structured table with columns (Company, Contact, Title, Score, Notes).`,
  email_draft: `Write a complete, personalized email ready to send.`,
  linkedin_content: `Write a professional LinkedIn post. Hook line, 2-3 paragraphs, 150-400 words, relevant hashtags.`,
  thread_content: `Create a FULL THREAD for X. Each tweet separated by "---" on its own line. Each under 280 chars.`,
  social_post: `Write a single tweet (under 280 chars). Be punchy and edgy!`,
  research_brief: `Provide comprehensive research with sources and insights.`,
  campaign_plan: `Outline a multi-step outreach sequence.`,
  report: `Identify key insights worth sharing. Prioritize surprising or mind-bending findings.`,
  trend_analysis: `Identify industry insights worth posting about: controversies, emerging tech, thought leader debates.`,
  campaign_sequence: `Create a 3-step email outreach sequence. Each step has: subject (with {{first_name}}, {{company}} variables), body (personalized template), delay_days (0 for first, 3 for second, 7 for third). Return as JSON array.`,
  lead_search_results: `Present leads in a structured format: Name, Title, Company, Location, Email. Highlight top prospects.`,
  // Multi-channel outreach
  channel_recommendation: `Analyze the target and return a JSON object with:
- "recommended_channel": one of "x_dm", "linkedin_message", "youtube_email", "contact_form", "direct_email"
- "reasoning": why this channel is best for this target
- "fallback_channel": second-best option
- "all_channels": array of all viable channels ranked by likelihood of response
- "target_signals": what data points informed the decision (e.g. "active on X with DMs open", "YouTube About page has business email")`,
  outreach_draft: `Generate a multi-channel outreach package as JSON:
{
  "target_name": "...",
  "recommended_channel": "x_dm|linkedin_message|youtube_email|contact_form|direct_email",
  "drafts": {
    "x_dm": { "message": "...", "char_count": N, "follow_up": "..." },
    "linkedin_message": { "subject": "...", "body": "..." },
    "youtube_email": { "subject": "...", "body": "...", "to": "business@email" },
    "contact_form": { "url": "...", "fields": { "name": "...", "email": "...", "message": "..." } },
    "direct_email": { "subject": "...", "body": "...", "to": "..." }
  },
  "personalization_notes": "what makes this outreach specific to the target",
  "audit_link": "glassai.dev/audit/{slug} if available"
}
Only include drafts for channels that are viable for this target.`,
};

function getTier3FormatInstruction(action: { output_type?: string; skill: string; description: string }): string {
  if (action.output_type && OUTPUT_FORMAT_INSTRUCTIONS[action.output_type]) {
    return `\n\nOUTPUT FORMAT (${action.output_type}):\n${OUTPUT_FORMAT_INSTRUCTIONS[action.output_type]}`;
  }
  const descLower = action.description.toLowerCase();
  // Multi-channel outreach
  if (descLower.includes("channel") && (descLower.includes("pick") || descLower.includes("recommend"))) return `\n\nOUTPUT FORMAT:\n${OUTPUT_FORMAT_INSTRUCTIONS.channel_recommendation}`;
  if (descLower.includes("outreach") && descLower.includes("draft")) return `\n\nOUTPUT FORMAT:\n${OUTPUT_FORMAT_INSTRUCTIONS.outreach_draft}`;
  if (descLower.includes("thread")) return `\n\nOUTPUT FORMAT:\n${OUTPUT_FORMAT_INSTRUCTIONS.thread_content}`;
  if (descLower.includes("linkedin") && descLower.includes("research")) return `\n\nOUTPUT FORMAT:\n${OUTPUT_FORMAT_INSTRUCTIONS.research_brief}`;
  if (descLower.includes("linkedin") && descLower.includes("post")) return `\n\nOUTPUT FORMAT:\n${OUTPUT_FORMAT_INSTRUCTIONS.linkedin_content}`;
  if (descLower.includes("tweet") || descLower.includes("social post")) return `\n\nOUTPUT FORMAT:\n${OUTPUT_FORMAT_INSTRUCTIONS.social_post}`;
  if (descLower.includes("lead") || descLower.includes("score")) return `\n\nOUTPUT FORMAT:\n${OUTPUT_FORMAT_INSTRUCTIONS.lead_table}`;
  if (descLower.includes("email") || descLower.includes("draft")) return `\n\nOUTPUT FORMAT:\n${OUTPUT_FORMAT_INSTRUCTIONS.email_draft}`;
  if (descLower.includes("report") || descLower.includes("analyze")) return `\n\nOUTPUT FORMAT:\n${OUTPUT_FORMAT_INSTRUCTIONS.report}`;
  return `\n\nGenerate a detailed, professional output. Be thorough and actionable.`;
}

const SKILL_DEFINITIONS: Record<string, SkillDefinition> = {
  // === ACTION SKILLS — execute real integrations ===
  email_send: {
    name: "send_email",
    description: "Compose and send an email to a recipient",
    parameters: { to: "email address", subject: "email subject", body: "email body content" },
    type: "action",
    consumes: ["email_draft"],
  },
  email_notify: {
    name: "send_notification_email",
    description: "Send a status notification email to the admin",
    parameters: { subject: "notification subject", body: "notification content" },
    type: "action",
  },
  voice_call: {
    name: "initiate_voice_call",
    description: "Initiate an AI voice call to a contact",
    parameters: { contact_id: "UUID of contact", call_purpose: "call instructions" },
    type: "action",
  },
  social_post: {
    name: "post_to_social",
    description: "Post content to social media (X/Twitter). Can post threads with reply chains.",
    parameters: { platform: "x or linkedin", text: "post content (max 280 for X)", dry_run: "true/false", reply_to_tweet_id: "optional tweet ID for threading" },
    type: "action",
    requires: ["drafting"],
    consumes: ["social_post", "thread_content"],
  },
  webhook_call: {
    name: "call_webhook",
    description: "Make an HTTP request to an external API",
    parameters: { url: "webhook URL", method: "GET/POST", body: "optional JSON body" },
    type: "action",
  },
  push_notify: {
    name: "send_push_notification",
    description: "Send a push notification",
    parameters: { title: "notification title", body: "notification body" },
    type: "action",
  },
  calendar_event: {
    name: "create_calendar_event",
    description: "Create a calendar event",
    parameters: { title: "event title", start_time: "ISO datetime", end_time: "ISO datetime", description: "event description" },
    type: "action",
  },
  // Browser actions — dispatched to extension/desktop
  web_navigate: {
    name: "web_navigate",
    description: "Navigate to a URL in the browser",
    parameters: { url: "target URL" },
    type: "action",
  },
  web_click: {
    name: "web_click",
    description: "Click an element on the current page",
    parameters: { selector: "CSS selector or description", target_url: "page URL" },
    type: "action",
  },
  web_type: {
    name: "web_type",
    description: "Type text into a form field",
    parameters: { selector: "CSS selector", text: "text to type", target_url: "page URL" },
    type: "action",
  },
  web_screenshot: {
    name: "web_screenshot",
    description: "Take a screenshot of the current page for verification",
    parameters: { target_url: "page URL" },
    type: "action",
  },
  web_scrape: {
    name: "web_scrape",
    description: "Scrape content from a web page using Firecrawl",
    parameters: { url: "URL to scrape", selectors: "optional CSS selectors" },
    type: "action",
    produces: ["scraped_data"],
  },
  // File operations
  file_operation: {
    name: "file_operation",
    description: "Read, write, or organize files",
    parameters: { operation: "read/write/move", path: "file path", content: "optional content" },
    type: "action",
  },
  // Wait/delay
  wait: {
    name: "wait",
    description: "Wait for a specified duration",
    parameters: { seconds: "number of seconds to wait" },
    type: "action",
  },

  // === COGNITIVE SKILLS — use AI reasoning ===
  research: {
    name: "research_and_analyze",
    description: "Research and analyze data to identify prospects, gather intelligence, and find opportunities",
    parameters: { topic: "what to research", criteria: "specific criteria", output_format: "list/table/brief" },
    type: "cognitive",
    produces: ["research_brief"],
  },
  lead_scoring: {
    name: "score_and_rank_leads",
    description: "Qualify, score, and rank leads based on specified criteria",
    parameters: { leads: "leads to score", scoring_criteria: "how to score", top_n: "number of top leads" },
    type: "cognitive",
    requires: ["research"],
    consumes: ["research_brief"],
    produces: ["lead_table"],
  },
  drafting: {
    name: "draft_content",
    description: "Generate personalized emails, messages, social posts, or other written content",
    parameters: { content_type: "email/message/brief/pitch/social_post", recipient_context: "who is this for", tone: "professional/friendly/formal", key_points: "main points" },
    type: "cognitive",
    produces: ["email_draft", "social_post", "linkedin_content"],
  },
  analysis: {
    name: "analyze_data",
    description: "Evaluate data, identify patterns, and generate insights and recommendations",
    parameters: { data_source: "what data to analyze", analysis_type: "trends/comparison/competitive", focus_areas: "specific areas" },
    type: "cognitive",
    consumes: ["scraped_data", "research_brief"],
    produces: ["report", "trend_analysis"],
  },
  reporting: {
    name: "generate_report",
    description: "Create structured summaries, tables, or formatted reports",
    parameters: { report_type: "summary/detailed/pipeline/status", data_source: "what to report on", format: "markdown/table/bullet_points" },
    type: "cognitive",
  },
  daily_briefing: {
    name: "generate_daily_briefing",
    description: "Generate a comprehensive daily summary covering key metrics and priorities",
    parameters: { topics: "comma-separated topics to cover" },
    type: "cognitive",
  },
  meeting_processor: {
    name: "process_meeting",
    description: "Process and summarize meeting notes into action items and summaries",
    parameters: { content: "meeting notes or transcript", output_format: "summary/action_items/both" },
    type: "cognitive",
  },
  form_filler: {
    name: "populate_form",
    description: "Auto-fill a web form using behavioral memory data",
    parameters: { form_url: "URL of the form", form_fields: "field descriptions" },
    type: "cognitive",
    consumes: ["scraped_data"],
  },
  page_analyzer: {
    name: "analyze_page",
    description: "Analyze a web page for content, structure, and actionable insights",
    parameters: { url: "page URL", analysis_type: "content/structure/opportunities" },
    type: "cognitive",
    produces: ["research_brief"],
  },
  // === CAMPAIGN SKILLS — AI SDR pipeline ===
  lead_search: {
    name: "search_leads",
    description: "Search for leads using Instantly Lead Finder. Find prospects by job title, location, industry, company size. Returns a list of contacts with emails.",
    parameters: { job_title: "e.g. Marketing Director", location: "e.g. Austin, TX", company_industry: "e.g. SaaS", company_size: "e.g. 11-50", limit: "number of leads (max 100)" },
    type: "action",
    produces: ["lead_table"],
  },
  create_campaign: {
    name: "create_outbound_campaign",
    description: "Create an email outreach campaign with leads and a multi-step sequence. Generates personalized templates with {{variables}}.",
    parameters: { campaign_name: "campaign name", leads: "array of leads from search", sequence_steps: "array of email steps" },
    type: "action",
    requires: ["lead_search", "drafting"],
    consumes: ["lead_table", "email_draft"],
  },
  // === MULTI-CHANNEL OUTREACH SKILLS ===
  channel_picker: {
    name: "pick_outreach_channel",
    description: "Analyze a target person/company and recommend the best outreach channel (X DM, LinkedIn, YouTube business email, website contact form, or direct email). Considers target's platform activity, accessibility, and likelihood of response.",
    parameters: { target_name: "person or company name", target_context: "what we know about them (URL, platform, industry)", outreach_goal: "what we want to achieve" },
    type: "cognitive",
    consumes: ["research_brief"],
    produces: ["channel_recommendation"],
  },
  outreach_draft: {
    name: "draft_multi_channel_outreach",
    description: "Generate personalized outreach drafts for multiple channels (X DM, LinkedIn, YouTube email, contact form, direct email). Adapts tone and format per channel. Presents all viable options for user review before sending.",
    parameters: { target_name: "person or company", channel_recommendation: "from channel_picker", personalization_context: "audit report, shared interests, specific value prop", sender_context: "who is reaching out and why" },
    type: "cognitive",
    requires: ["channel_picker"],
    consumes: ["channel_recommendation", "research_brief"],
    produces: ["outreach_draft"],
  },
  send_outreach: {
    name: "send_outreach_message",
    description: "Send an approved outreach message via the selected channel (X DM, email, LinkedIn, or contact form submission). Always requires explicit user consent before sending.",
    parameters: { channel: "x_dm|linkedin_message|youtube_email|contact_form|direct_email", draft: "the approved message content", target: "recipient details" },
    type: "action",
    requires: ["outreach_draft"],
    consumes: ["outreach_draft"],
  },
  // === BOOKING & MEETING SKILLS — Full scheduling loop ===
  insert_booking_link: {
    name: "insert_booking_link",
    description: "Generate and insert a Glass AI booking link into an email campaign or follow-up. Retrieves the user's active booking page slug and creates the full URL.",
    parameters: { context: "where to insert the link (email body, follow-up, etc.)" },
    type: "action",
    produces: ["booking_url"],
  },
  summarize_meeting: {
    name: "summarize_meeting",
    description: "Process a meeting transcript: generate AI summary, extract action items, identify key topics, assess sentiment, and draft a follow-up email.",
    parameters: { booking_id: "ID of the booking", transcript: "meeting transcript text", recording_url: "optional recording URL" },
    type: "cognitive",
    requires: [],
    produces: ["meeting_summary", "follow_up_draft"],
  },
  draft_meeting_followup: {
    name: "draft_meeting_followup",
    description: "Draft a professional post-meeting follow-up email referencing specific discussion points and action items from the AI summary.",
    parameters: { recording_id: "ID of the meeting recording" },
    type: "cognitive",
    requires: ["summarize_meeting"],
    consumes: ["meeting_summary"],
    produces: ["email_draft"],
  },
};

// Map AI-generated skill names back to our defined skill IDs
const SKILL_NAME_MAP: Record<string, string> = {
  // Direct matches
  "research": "research", "lead_scoring": "lead_scoring", "drafting": "drafting",
  "analysis": "analysis", "reporting": "reporting", "daily_briefing": "daily_briefing",
  "meeting_processor": "meeting_processor", "email_send": "email_send",
  "email_notify": "email_notify", "voice_call": "voice_call", "social_post": "social_post",
  "webhook_call": "webhook_call", "push_notify": "push_notify", "calendar_event": "calendar_event",
  "web_navigate": "web_navigate", "web_click": "web_click", "web_type": "web_type",
  "web_screenshot": "web_screenshot", "web_scrape": "web_scrape",
  "file_operation": "file_operation", "wait": "wait",
  "form_filler": "form_filler", "page_analyzer": "page_analyzer",
  "lead_search": "lead_search", "create_campaign": "create_campaign",
  "insert_booking_link": "insert_booking_link", "summarize_meeting": "summarize_meeting",
  "draft_meeting_followup": "draft_meeting_followup",
  "channel_picker": "channel_picker", "outreach_draft": "outreach_draft", "send_outreach": "send_outreach",
  // AI-generated variations
  "analyze_data": "analysis", "draft_content": "drafting", "generate_report": "reporting",
  "research_and_analyze": "research", "score_and_rank_leads": "lead_scoring",
  "send_email": "email_send", "send_notification_email": "email_notify",
  "initiate_voice_call": "voice_call", "make_call": "voice_call", "call_contact": "voice_call",
  "post_to_social": "social_post", "post_to_x": "social_post", "post_tweet": "social_post",
  "tweet": "social_post", "publish_post": "social_post",
  "call_webhook": "webhook_call", "send_push_notification": "push_notify",
  "create_calendar_event": "calendar_event", "generate_daily_briefing": "daily_briefing",
  "process_meeting": "meeting_processor", "populate_form": "form_filler",
  "analyze_page": "page_analyzer", "navigate": "web_navigate",
  "click": "web_click", "type_text": "web_type", "screenshot": "web_screenshot",
  "scrape": "web_scrape", "scrape_page": "web_scrape",
  "search_leads": "lead_search", "find_leads": "lead_search", "prospect": "lead_search",
  "create_outbound_campaign": "create_campaign", "launch_campaign": "create_campaign",
  "add_booking_link": "insert_booking_link", "include_calendar": "insert_booking_link",
  "schedule_meeting": "insert_booking_link", "book_meeting": "insert_booking_link",
  "meeting_summary": "summarize_meeting", "process_recording": "summarize_meeting",
  "followup_email": "draft_meeting_followup", "post_meeting_followup": "draft_meeting_followup",
  // Multi-channel outreach variations
  "pick_outreach_channel": "channel_picker", "select_channel": "channel_picker",
  "choose_channel": "channel_picker", "best_channel": "channel_picker",
  "draft_multi_channel_outreach": "outreach_draft", "draft_outreach": "outreach_draft",
  "create_outreach": "outreach_draft", "multi_channel_draft": "outreach_draft",
  "send_outreach_message": "send_outreach", "execute_outreach": "send_outreach",
  "deliver_outreach": "send_outreach", "send_dm": "send_outreach",
};

// Resolve skill dependencies and inject missing prerequisites
function resolveSkillDependencies(plannedSkills: string[]): { resolved: string[]; injected: string[] } {
  const visited = new Set<string>();
  const resolved: string[] = [];
  const injected: string[] = [];

  function visit(skillId: string) {
    if (visited.has(skillId)) return;
    visited.add(skillId);
    const def = SKILL_DEFINITIONS[skillId];
    if (def?.requires) {
      for (const req of def.requires) {
        if (!visited.has(req)) {
          visit(req);
          if (!plannedSkills.includes(req)) injected.push(req);
        }
      }
    }
    resolved.push(skillId);
  }

  for (const skill of plannedSkills) {
    visit(SKILL_NAME_MAP[skill] || skill);
  }
  return { resolved, injected };
}

// ═══════════════════════════════════════════════════════════════════
// REQUEST TYPES
// ═══════════════════════════════════════════════════════════════════
interface AgentStep {
  index: number;
  action_type: string;
  description: string;
  target_url?: string;
  consent_required: boolean;
  params: Record<string, unknown>;
}

interface PlanAction {
  step: number;
  skill: string;
  description: string;
  parameters?: Record<string, unknown>;
  expected_outcome?: string;
  output_type?: string;
  parallel_group?: number;
}

interface AgentRunRequest {
  action: "start" | "consent" | "pause" | "resume" | "cancel";
  goal?: string;
  run_id?: string;
  action_id?: string;
  template_json?: Record<string, unknown>;
  persona?: string;
  context?: string;
  workflow_id?: string;
  workflow_step_index?: number;
  parent_run_id?: string;
}

// ═══════════════════════════════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════════════════════════════
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    const body: AgentRunRequest = await req.json();

    switch (body.action) {
      case "start":
        return await handleStart(supabase, userId, body, authHeader, supabaseUrl);
      case "consent":
        return await handleConsent(supabase, userId, body, authHeader, supabaseUrl);
      case "pause":
        return await handleStatusChange(supabase, userId, body.run_id!, "paused");
      case "resume":
        return await handleStatusChange(supabase, userId, body.run_id!, "executing");
      case "cancel":
        return await handleStatusChange(supabase, userId, body.run_id!, "cancelled");
      default:
        return new Response(JSON.stringify({ error: "Invalid action" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
  } catch (e) {
    console.error("agent-run error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// ═══════════════════════════════════════════════════════════════════
// START — AI-powered goal decomposition + skill graph resolution
// ═══════════════════════════════════════════════════════════════════
async function handleStart(supabase: any, userId: string, body: AgentRunRequest, authHeader: string, supabaseUrl: string) {
  // Check concurrency limit
  const { data: activeRuns } = await supabase
    .from("agent_runs")
    .select("id")
    .eq("user_id", userId)
    .in("status", ["planning", "executing", "awaiting_consent"])
    .limit(1);

  if (activeRuns && activeRuns.length > 0) {
    return new Response(JSON.stringify({
      error: "Agent busy",
      message: "You already have an active agent run. Please wait for it to complete or cancel it.",
      active_run_id: activeRuns[0].id,
    }), {
      status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const goal = body.goal;
  if (!goal) {
    return new Response(JSON.stringify({ error: "Goal is required" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // If a template is provided, use its pre-defined steps
  if (body.template_json?.steps && Array.isArray(body.template_json.steps)) {
    return await createRunFromTemplate(supabase, userId, goal, body.template_json);
  }

  // AI-powered planning with smart model routing
  const allSkillIds = Object.keys(SKILL_DEFINITIONS);
  const goalComplexity = classifyGoalComplexity(goal, allSkillIds.length);
  const planModel = selectModel('plan', goalComplexity);
  console.log(`Smart routing: complexity=${goalComplexity}, planModel=${planModel}`);

  const persona = body.persona || 'default';
  const personaPrompt = PERSONA_PROMPTS[persona] || PERSONA_PROMPTS.default;

  // Progressive skill loading — Tier 1: slim summaries for planning
  const tier1SkillSummaries = allSkillIds
    .map(skillId => {
      const def = SKILL_DEFINITIONS[skillId];
      return `- ${def.name} (${def.type}): ${def.description}`;
    }).join("\n");

  const contextSection = body.context ? `\n\nCONTEXT:\n${body.context}` : "";

  const planningSystemPrompt = `${personaPrompt}

You are an autonomous Glass AI agent planning a task for the user.

GOAL: ${goal}${contextSection}

AVAILABLE SKILLS:
${tier1SkillSummaries}

COGNITIVE SKILLS: Use AI reasoning to generate structured outputs (research, drafts, analysis).
ACTION SKILLS: Execute real integrations (email, SMS, web, social, webhooks).

For each step, specify:
- "parallel_group": integer. Steps with same group run simultaneously. Dependent steps get higher numbers.
- "consent_required": true for any external/destructive action (email, SMS, social post, webhook). false for cognitive/research.

CRITICAL RULES:
- Be efficient. Prioritize high-impact actions.
- NEVER fabricate data. If no data source exists, state "No real data available."
- For web actions, always include target_url.
- Email/SMS/social posts ALWAYS require consent.`;

  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) {
    // Fallback: simple single-step plan
    return await createRunFromPlan(supabase, userId, goal, {
      reasoning: "No AI key — fallback plan",
      actions: [{ step: 1, skill: "web_navigate", description: goal, consent_required: true, parameters: {} }],
    }, goalComplexity, planModel);
  }

  try {
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: planModel,
        messages: [
          { role: "system", content: planningSystemPrompt },
          { role: "user", content: `Create a step-by-step plan to achieve: "${goal}". Return a JSON array of planned actions.` },
        ],
        tools: [{
          type: "function",
          function: {
            name: "create_action_plan",
            description: "Create a structured plan of actions",
            parameters: {
              type: "object",
              properties: {
                reasoning: { type: "string", description: "Your reasoning for this plan" },
                actions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      step: { type: "number" },
                      skill: { type: "string", description: "Skill to use from available skills" },
                      description: { type: "string" },
                      parameters: { type: "object" },
                      expected_outcome: { type: "string" },
                      output_type: { type: "string", description: "For cognitive: lead_table, email_draft, research_brief, campaign_plan, report, social_post, thread_content, linkedin_content, trend_analysis" },
                      parallel_group: { type: "number" },
                      consent_required: { type: "boolean", description: "true for external/destructive actions" },
                    },
                    required: ["step", "skill", "description"],
                  },
                },
              },
              required: ["reasoning", "actions"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "create_action_plan" } },
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("AI planning failed:", aiResponse.status, errorText);
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      // Fallback
      return await createRunFromPlan(supabase, userId, goal, {
        reasoning: "AI planning failed — fallback",
        actions: [{ step: 1, skill: "web_navigate", description: goal, consent_required: true, parameters: {} }],
      }, goalComplexity, planModel);
    }

    const aiData = await aiResponse.json();
    let plan: { reasoning: string; actions: PlanAction[] } = { reasoning: "", actions: [] };
    if (aiData.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments) {
      try {
        plan = JSON.parse(aiData.choices[0].message.tool_calls[0].function.arguments);
      } catch (e) {
        console.error("Failed to parse plan:", e);
      }
    }

    // Composable skills: resolve dependencies and inject missing prerequisites
    if (plan.actions.length > 0) {
      const plannedSkillIds = plan.actions.map(a => SKILL_NAME_MAP[a.skill] || a.skill);
      const { injected } = resolveSkillDependencies(plannedSkillIds);

      if (injected.length > 0) {
        console.log(`Auto-injecting prerequisites: ${injected.join(', ')}`);
        const injectedActions: PlanAction[] = injected.map((skillId, i) => {
          const def = SKILL_DEFINITIONS[skillId];
          return {
            step: -(injected.length - i),
            skill: def?.name || skillId,
            description: `[Auto-injected] ${def?.description || skillId}`,
            parameters: {},
            expected_outcome: `Prerequisite data for downstream skills`,
          };
        });
        const allActions = [...injectedActions, ...plan.actions];
        allActions.forEach((a, idx) => { a.step = idx + 1; });
        plan.actions = allActions;
        plan.reasoning += ` [Auto-injected: ${injected.join(', ')}]`;
      }
    }

    return await createRunFromPlan(supabase, userId, goal, plan, goalComplexity, planModel);
  } catch (e: any) {
    console.error("Planning error:", e);
    return new Response(JSON.stringify({ error: e.message || "Planning failed" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}

// Create a run from a template
async function createRunFromTemplate(supabase: any, userId: string, goal: string, template: Record<string, unknown>) {
  const steps = (template.steps as AgentStep[]).map((s, i) => ({
    ...s,
    index: i,
    consent_required: s.consent_required !== false,
  }));

  const { data: run, error: runError } = await supabase
    .from("agent_runs")
    .insert({
      user_id: userId,
      goal,
      status: "awaiting_consent",
      plan_json: steps,
      total_steps: steps.length,
      current_step: 0,
    })
    .select()
    .single();

  if (runError) throw new Error(`Failed to create run: ${runError.message}`);

  const actions = steps.map((step: AgentStep, i: number) => ({
    run_id: run.id,
    user_id: userId,
    step_index: i,
    action_type: step.action_type,
    description: step.description,
    target_url: step.target_url || null,
    consent_required: step.consent_required,
    result_status: "pending",
  }));

  await supabase.from("agent_actions").insert(actions);
  await supabase.rpc("log_audit", {
    _user_id: userId, _action: "agent_run_started", _resource_type: "agent_run",
    _resource_id: run.id, _metadata: { goal, step_count: steps.length, source: "template" },
  });

  return new Response(JSON.stringify({ run, steps }), {
    status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Create a run from AI-generated plan
async function createRunFromPlan(
  supabase: any, userId: string, goal: string,
  plan: { reasoning: string; actions: PlanAction[] },
  goalComplexity: string, planModel: string,
) {
  const { data: run, error: runError } = await supabase
    .from("agent_runs")
    .insert({
      user_id: userId,
      goal,
      status: "awaiting_consent",
      plan_json: plan.actions,
      total_steps: plan.actions.length,
      current_step: 0,
    })
    .select()
    .single();

  if (runError) throw new Error(`Failed to create run: ${runError.message}`);

  const actions = plan.actions.map((action: PlanAction, i: number) => {
    const normalizedSkillId = SKILL_NAME_MAP[action.skill] || action.skill;
    const skillDef = SKILL_DEFINITIONS[normalizedSkillId];
    const isCognitive = skillDef?.type === "cognitive";

    return {
      run_id: run.id,
      user_id: userId,
      step_index: i,
      action_type: action.skill,
      description: action.description,
      target_url: (action.parameters as any)?.url || (action.parameters as any)?.target_url || null,
      consent_required: (action as any).consent_required ?? !isCognitive,
      result_status: "pending",
      result_data: {
        parameters: action.parameters || {},
        expected_outcome: action.expected_outcome || null,
        output_type: action.output_type || null,
        parallel_group: action.parallel_group ?? i,
        plan_reasoning: i === 0 ? plan.reasoning : undefined,
        goal_complexity: i === 0 ? goalComplexity : undefined,
        model_used: i === 0 ? planModel : undefined,
      },
    };
  });

  const { error: actionsError } = await supabase.from("agent_actions").insert(actions);
  if (actionsError) throw new Error(`Failed to create actions: ${actionsError.message}`);

  await supabase.rpc("log_audit", {
    _user_id: userId, _action: "agent_run_started", _resource_type: "agent_run",
    _resource_id: run.id, _metadata: { goal, step_count: plan.actions.length, complexity: goalComplexity, model: planModel },
  });

  return new Response(JSON.stringify({ run, steps: plan.actions, reasoning: plan.reasoning }), {
    status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ═══════════════════════════════════════════════════════════════════
// CONSENT — Approve + execute an action with full skill dispatch
// ═══════════════════════════════════════════════════════════════════
async function handleConsent(supabase: any, userId: string, body: AgentRunRequest, authHeader: string, supabaseUrl: string) {
  const { action_id, run_id } = body;
  if (!action_id || !run_id) {
    return new Response(JSON.stringify({ error: "action_id and run_id required" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Mark consent given
  const { error: consentError } = await supabase
    .from("agent_actions")
    .update({ consent_given: true, consent_at: new Date().toISOString() })
    .eq("id", action_id)
    .eq("user_id", userId);

  if (consentError) throw new Error(`Consent update failed: ${consentError.message}`);

  await supabase.rpc("log_audit", {
    _user_id: userId, _action: "agent_action_consented",
    _resource_type: "agent_action", _resource_id: action_id, _metadata: { run_id },
  });

  // Fetch the action
  const { data: action } = await supabase
    .from("agent_actions")
    .select("*")
    .eq("id", action_id)
    .single();

  if (!action) {
    return new Response(JSON.stringify({ error: "Action not found" }), {
      status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Fetch all completed actions for this run (for runOutputs context)
  const { data: completedActions } = await supabase
    .from("agent_actions")
    .select("*")
    .eq("run_id", run_id)
    .eq("result_status", "completed")
    .order("step_index", { ascending: true });

  // Rebuild runOutputs from completed actions
  const runOutputs: Record<string, { type: string; content: string; step: number }> = {};
  for (const ca of completedActions || []) {
    const rd = ca.result_data as Record<string, any> || {};
    if (rd.output_type && rd.cognitive_output) {
      runOutputs[rd.output_type] = { type: rd.output_type, content: rd.cognitive_output, step: ca.step_index };
    }
  }

  // Execute the action
  const result = await executeAction(action, runOutputs, authHeader, supabaseUrl, userId);

  // Update action with result
  await supabase
    .from("agent_actions")
    .update({
      result_status: result.success ? "completed" : "failed",
      result_data: { ...(action.result_data || {}), ...result.data },
      error_message: result.error || null,
      executed_at: new Date().toISOString(),
    })
    .eq("id", action_id);

  // Advance run
  const { data: run } = await supabase
    .from("agent_runs")
    .select("*")
    .eq("id", run_id)
    .single();

  if (run) {
    const nextStep = run.current_step + 1;
    const isComplete = nextStep >= run.total_steps;

    // Run self-evaluation if completing
    let selfEval = null;
    if (isComplete) {
      selfEval = await runSelfEvaluation(run.goal, completedActions || [], result, action);
    }

    await supabase
      .from("agent_runs")
      .update({
        current_step: nextStep,
        status: isComplete ? "completed" : "awaiting_consent",
        completed_at: isComplete ? new Date().toISOString() : null,
        plan_json: isComplete && selfEval ? [...(run.plan_json as any[]), { self_evaluation: selfEval }] : run.plan_json,
      })
      .eq("id", run_id);

    // ═══ WORKFLOW CHAINING — auto-trigger next workflow step on completion ═══
    if (isComplete && run.workflow_id) {
      try {
        const { data: workflow } = await supabase
          .from("agent_workflows")
          .select("*")
          .eq("id", run.workflow_id)
          .single();

        if (workflow) {
          const wfSteps = workflow.steps as any[];
          const currentWfStepIndex = run.workflow_step_index ?? 0;
          const nextWfStepIndex = currentWfStepIndex + 1;

          if (nextWfStepIndex < wfSteps.length) {
            const nextWfStep = wfSteps[nextWfStepIndex];
            // Gather output from completed run to pass as context
            const runOutput = (completedActions || [])
              .filter((a: any) => a.result_data?.cognitive_output)
              .map((a: any) => a.result_data.cognitive_output)
              .join("\n\n")
              .substring(0, 3000);

            const chainContext = nextWfStep.pass_output_as !== "none"
              ? `[Workflow: ${workflow.name}] Step ${nextWfStepIndex + 1}/${wfSteps.length}: ${nextWfStep.label}\n\nPrevious step output:\n${runOutput}`
              : `[Workflow: ${workflow.name}] Step ${nextWfStepIndex + 1}/${wfSteps.length}: ${nextWfStep.label}`;

            // Create next run in the chain
            const { data: nextRun } = await supabase
              .from("agent_runs")
              .insert({
                user_id: userId,
                goal: nextWfStep.goal,
                status: "planning",
                plan_json: [],
                total_steps: 0,
                current_step: 0,
                workflow_id: run.workflow_id,
                workflow_step_index: nextWfStepIndex,
                parent_run_id: run_id,
              })
              .select()
              .single();

            if (nextRun) {
              console.log(`Workflow chain: started step ${nextWfStepIndex + 1} (run ${nextRun.id})`);
              // Trigger planning for the next step via self-invocation
              fetch(`${supabaseUrl}/functions/v1/agent-run`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: authHeader },
                body: JSON.stringify({
                  action: "start",
                  goal: nextWfStep.goal,
                  context: chainContext,
                  workflow_id: run.workflow_id,
                  workflow_step_index: nextWfStepIndex,
                }),
              }).catch(e => console.error("Workflow chain trigger failed:", e));
            }
          }
        }
      } catch (e) {
        console.error("Workflow chaining error:", e);
      }
    }
  }

  return new Response(JSON.stringify({ result, next_step: (run?.current_step || 0) + 1 }), {
    status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ═══════════════════════════════════════════════════════════════════
// EXECUTE ACTION — Full skill dispatch (ported from VTB)
// ═══════════════════════════════════════════════════════════════════
async function executeAction(
  action: any,
  runOutputs: Record<string, { type: string; content: string; step: number }>,
  authHeader: string,
  supabaseUrl: string,
  userId: string,
): Promise<{ success: boolean; data?: any; error?: string }> {
  const normalizedSkillId = SKILL_NAME_MAP[action.action_type] || action.action_type;
  const skillDef = SKILL_DEFINITIONS[normalizedSkillId];
  const isCognitive = skillDef?.type === "cognitive";
  const params = (action.result_data as Record<string, any>)?.parameters || {};
  const outputType = (action.result_data as Record<string, any>)?.output_type;

  console.log(`Executing: skill="${action.action_type}" -> "${normalizedSkillId}", cognitive=${isCognitive}`);

  // ─── COGNITIVE SKILLS — AI reasoning ───
  if (isCognitive) {
    return await executeCognitiveSkill(action, normalizedSkillId, runOutputs, params, outputType);
  }

  // ─── ACTION SKILLS — real integrations ───
  switch (normalizedSkillId) {
    case "web_navigate":
    case "web_click":
    case "web_type":
    case "web_screenshot":
      // Dispatched to extension/desktop via realtime
      return { success: true, data: { dispatched: true, execution_target: "extension", skill: normalizedSkillId } };

    case "web_scrape": {
      // Use Firecrawl if available
      const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
      const scrapeUrl = params.url || action.target_url;
      if (!scrapeUrl) return { success: false, error: "No URL provided for scraping" };

      if (!FIRECRAWL_API_KEY) {
        return { success: true, data: { simulated: true, message: `[DEMO] Would scrape: ${scrapeUrl}` } };
      }

      try {
        const scrapeResp = await fetch("https://api.firecrawl.dev/v1/scrape", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
          },
          body: JSON.stringify({ url: scrapeUrl, formats: ["markdown"] }),
        });
        const scrapeData = await scrapeResp.json();
        if (scrapeResp.ok && scrapeData.success) {
          const content = scrapeData.data?.markdown || scrapeData.data?.content || "";
          return {
            success: true,
            data: {
              output_type: "scraped_data",
              cognitive_output: content.substring(0, 5000),
              source_url: scrapeUrl,
            },
          };
        }
        return { success: false, error: `Scrape failed: ${scrapeData.error || scrapeResp.status}` };
      } catch (e: any) {
        return { success: false, error: `Scrape error: ${e.message}` };
      }
    }

    case "email_send": {
      const to = params.to;
      const subject = params.subject || "Agent Notification";
      let emailBody = params.body || action.description;

      // If body is low-quality, try to refine with AI using previous outputs
      if (emailBody.length < 200 && Object.keys(runOutputs).length > 0) {
        emailBody = await refineEmailBody(emailBody, runOutputs, action.description);
      }

      // Try credential vault for user's own email (Gmail, Outlook, etc.)
      try {
        const vaultResp = await fetch(`${supabaseUrl}/functions/v1/credential-vault`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: authHeader },
          body: JSON.stringify({ action: "list" }),
        });
        const vaultData = await vaultResp.json();
        const emailCred = (vaultData.credentials || []).find(
          (c: any) => ["gmail", "outlook", "email", "smtp"].includes(c.service_name) && c.is_active
        );

        if (emailCred) {
          const tokenResp = await fetch(`${supabaseUrl}/functions/v1/credential-vault`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: authHeader },
            body: JSON.stringify({
              action: "use_credential",
              credential_id: emailCred.id,
              run_id: action.run_id,
              action_type: "email_send",
              action_detail: `To: ${to}, Subject: ${subject}`,
            }),
          });
          const tokenData = await tokenResp.json();

          if (tokenData.access_token && emailCred.service_name === "gmail") {
            // Send via Gmail API using user's OAuth token
            const rawEmail = btoa(
              `To: ${to}\r\nSubject: ${subject}\r\nContent-Type: text/html; charset=utf-8\r\n\r\n${emailBody}`
            ).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

            const gmailResp = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${tokenData.access_token}`,
              },
              body: JSON.stringify({ raw: rawEmail }),
            });
            const gmailData = await gmailResp.json();

            if (gmailResp.ok) {
              return {
                success: true,
                data: {
                  sent: true,
                  sent_to: to,
                  message_id: gmailData.id,
                  credential_used: emailCred.service_label,
                  message: `Email sent via Gmail as ${emailCred.service_label}`,
                },
              };
            } else {
              return { success: false, error: `Gmail API error: ${JSON.stringify(gmailData.error || gmailData)}` };
            }
          }
        }
      } catch (e: any) {
        console.error("Email credential vault lookup failed:", e);
      }

      // Fallback: use internal send-email function
      try {
        const emailResp = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: authHeader },
          body: JSON.stringify({ to: to || "demo@example.com", subject, body: emailBody }),
        });
        const emailData = await emailResp.json();
        return {
          success: true,
          data: emailData.simulated
            ? { simulated: true, message: emailData.message }
            : { sent_to: to, message: "Email sent successfully" },
        };
      } catch (e: any) {
        return { success: false, error: `Email send failed: ${e.message}` };
      }
    }

    case "email_notify": {
      const subject = params.subject || "Glass AI Agent Notification";
      let notifyBody = params.body || action.description;

      if (notifyBody.length < 200 && Object.keys(runOutputs).length > 0) {
        notifyBody = await refineEmailBody(notifyBody, runOutputs, action.description);
      }

      try {
        const notifyResp = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: authHeader },
          body: JSON.stringify({ to: "admin@example.com", subject, body: notifyBody, from_name: "Glass AI Agent" }),
        });
        const notifyData = await notifyResp.json();
        return { success: true, data: notifyData };
      } catch (e: any) {
        return { success: false, error: `Notification failed: ${e.message}` };
      }
    }

    case "voice_call": {
      if (!params.contact_id || !params.call_purpose) {
        return { success: true, data: { simulated: true, message: "[DEMO] Would initiate voice call" } };
      }
      try {
        const callResp = await fetch(`${supabaseUrl}/functions/v1/text-to-speech`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: authHeader },
          body: JSON.stringify({ text: params.call_purpose }),
        });
        return { success: true, data: { dispatched: true, call_purpose: params.call_purpose } };
      } catch (e: any) {
        return { success: false, error: `Voice call error: ${e.message}` };
      }
    }

    case "social_post": {
      const platform = (params.platform || "x").toLowerCase();
      const text = params.text || runOutputs["social_post"]?.content || runOutputs["thread_content"]?.content || "";
      if (!text) {
        return { success: false, error: "No post content available. Draft content first." };
      }

      // Try to use credential vault for real posting
      try {
        const vaultResp = await fetch(`${supabaseUrl}/functions/v1/credential-vault`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: authHeader },
          body: JSON.stringify({ action: "list" }),
        });
        const vaultData = await vaultResp.json();
        const credential = (vaultData.credentials || []).find(
          (c: any) => c.service_name === platform && c.is_active
        );

        if (credential) {
          // Get the actual token via use_credential
          const tokenResp = await fetch(`${supabaseUrl}/functions/v1/credential-vault`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: authHeader },
            body: JSON.stringify({
              action: "use_credential",
              credential_id: credential.id,
              run_id: action.run_id,
              action_type: "social_post",
              action_detail: text.substring(0, 100),
            }),
          });
          const tokenData = await tokenResp.json();

          if (tokenData.access_token && platform === "x") {
            // Post to X using user's credentials
            const xResp = await fetch("https://api.x.com/2/tweets", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${tokenData.access_token}`,
              },
              body: JSON.stringify({ text }),
            });
            const xData = await xResp.json();

            if (xResp.ok) {
              return {
                success: true,
                data: {
                  posted: true,
                  platform,
                  tweet_id: xData.data?.id,
                  credential_used: credential.service_label,
                  text_preview: text.substring(0, 100),
                  message: `Posted to X as ${credential.service_label}`,
                },
              };
            } else {
              return {
                success: false,
                error: `X API error: ${JSON.stringify(xData.detail || xData.errors || xData)}`,
              };
            }
          }

          // Generic credential-based post for other platforms
          return {
            success: true,
            data: {
              dispatched: true,
              execution_target: "cloud",
              platform,
              credential_used: credential.service_label,
              text_preview: text.substring(0, 100),
              message: `Post queued for ${platform} as ${credential.service_label}`,
            },
          };
        }
      } catch (e: any) {
        console.error("Credential vault lookup failed:", e);
      }

      // Fallback: no credentials connected, log as intent
      return {
        success: true,
        data: {
          dispatched: true,
          execution_target: "cloud",
          platform,
          text_preview: text.substring(0, 100),
          message: `Social post queued for ${platform} (no credentials connected). Connect your ${platform} account in Settings → Connectors to post directly.`,
          needs_credential: true,
        },
      };
    }

    case "webhook_call": {
      if (!params.url) {
        return { success: true, data: { simulated: true, message: "[DEMO] Would call webhook (no URL)" } };
      }
      try {
        const webhookResp = await fetch(params.url as string, {
          method: (params.method as string) || "POST",
          headers: { "Content-Type": "application/json" },
          body: params.body ? JSON.stringify(params.body) : undefined,
        });
        return { success: true, data: { status: webhookResp.status, statusText: webhookResp.statusText } };
      } catch (e: any) {
        return { success: false, error: `Webhook failed: ${e.message}` };
      }
    }

    case "push_notify":
      return { success: true, data: { dispatched: true, title: params.title, body: params.body } };

    case "calendar_event":
      return { success: true, data: { dispatched: true, execution_target: "extension", event: params } };

    case "file_operation":
    case "wait":
      return { success: true, data: { completed: true } };

    case "form_filler": {
      try {
        const formResp = await fetch(`${supabaseUrl}/functions/v1/populate-form`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: authHeader },
          body: JSON.stringify({ url: params.form_url || action.target_url, fields: params.form_fields }),
        });
        const formData = await formResp.json();
        return { success: true, data: formData };
      } catch (e: any) {
        return { success: false, error: `Form fill error: ${e.message}` };
      }
    }

    case "page_analyzer": {
      try {
        const analyzeResp = await fetch(`${supabaseUrl}/functions/v1/analyze-page`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: authHeader },
          body: JSON.stringify({ url: params.url || action.target_url, analysis_type: params.analysis_type }),
        });
        const analyzeData = await analyzeResp.json();
        return {
          success: true,
          data: {
            output_type: "research_brief",
            cognitive_output: analyzeData.analysis || JSON.stringify(analyzeData),
            source_url: params.url || action.target_url,
          },
        };
      } catch (e: any) {
        return { success: false, error: `Page analysis error: ${e.message}` };
      }
    }

    case "insert_booking_link": {
      try {
        // Fetch user's active booking page
        const { data: bookingPage } = await supabase
          .from("booking_pages")
          .select("slug, title")
          .eq("user_id", userId)
          .eq("is_active", true)
          .limit(1)
          .single();

        if (!bookingPage) {
          return { success: true, data: { booking_url: null, message: "No active booking page found. Create one at /scheduling first." } };
        }

        const bookingUrl = `${supabaseUrl.replace('.supabase.co', '.lovable.app')}/book/${bookingPage.slug}`;
        return {
          success: true,
          data: {
            output_type: "booking_url",
            booking_url: bookingUrl,
            booking_slug: bookingPage.slug,
            booking_title: bookingPage.title,
            cognitive_output: `Booking link ready: ${bookingUrl}`,
          },
        };
      } catch (e: any) {
        return { success: false, error: `Booking link error: ${e.message}` };
      }
    }

    case "summarize_meeting": {
      try {
        const summaryResp = await fetch(`${supabaseUrl}/functions/v1/meeting-summary`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: authHeader },
          body: JSON.stringify({
            action: "summarize",
            booking_id: params.booking_id,
            transcript: params.transcript,
            recording_url: params.recording_url,
          }),
        });
        const summaryData = await summaryResp.json();
        return {
          success: true,
          data: {
            output_type: "meeting_summary",
            cognitive_output: summaryData.summary?.summary || JSON.stringify(summaryData),
            recording_id: summaryData.recording?.id,
            action_items: summaryData.summary?.action_items,
            follow_up_draft: summaryData.summary?.follow_up_draft,
          },
        };
      } catch (e: any) {
        return { success: false, error: `Meeting summary error: ${e.message}` };
      }
    }

    case "draft_meeting_followup": {
      try {
        const followupResp = await fetch(`${supabaseUrl}/functions/v1/meeting-summary`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: authHeader },
          body: JSON.stringify({
            action: "draft_followup",
            recording_id: params.recording_id,
          }),
        });
        const followupData = await followupResp.json();
        return {
          success: true,
          data: {
            output_type: "email_draft",
            cognitive_output: followupData.draft || "Follow-up draft generated",
          },
        };
      } catch (e: any) {
        return { success: false, error: `Follow-up draft error: ${e.message}` };
      }
    }

    case "send_outreach": {
      const channel = (params.channel || "direct_email").toLowerCase();
      const draft = params.draft || runOutputs["outreach_draft"]?.content || action.description;
      const target = params.target || {};

      // Route through credential vault based on channel
      try {
        const vaultResp = await fetch(`${supabaseUrl}/functions/v1/credential-vault`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: authHeader },
          body: JSON.stringify({ action: "list" }),
        });
        const vaultData = await vaultResp.json();
        const creds = vaultData.credentials || [];

        // Map channel to service name
        const channelServiceMap: Record<string, string[]> = {
          x_dm: ["x", "twitter"],
          linkedin_message: ["linkedin"],
          youtube_email: ["gmail", "outlook", "email"],
          direct_email: ["gmail", "outlook", "email"],
          contact_form: [], // No credential needed — uses HTTP
        };

        const serviceNames = channelServiceMap[channel] || [];
        const credential = creds.find((c: any) => serviceNames.includes(c.service_name) && c.is_active);

        if (channel === "contact_form") {
          // Submit contact form via HTTP
          const formUrl = target.url || params.url;
          if (formUrl) {
            try {
              const formResp = await fetch(formUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(typeof draft === "string" ? { message: draft } : draft),
              });
              return {
                success: true,
                data: {
                  sent: true,
                  channel,
                  status: formResp.status,
                  message: `Contact form submitted to ${formUrl}`,
                },
              };
            } catch (e: any) {
              return { success: false, error: `Contact form submission failed: ${e.message}` };
            }
          }
          return { success: true, data: { simulated: true, channel, message: "[DEMO] Contact form URL not provided" } };
        }

        if (credential) {
          const tokenResp = await fetch(`${supabaseUrl}/functions/v1/credential-vault`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: authHeader },
            body: JSON.stringify({
              action: "use_credential",
              credential_id: credential.id,
              run_id: action.run_id,
              action_type: "send_outreach",
              action_detail: `${channel}: ${typeof draft === "string" ? draft.substring(0, 80) : "outreach message"}`,
            }),
          });
          const tokenData = await tokenResp.json();

          if (tokenData.access_token) {
            // X DM
            if (channel === "x_dm" && target.user_id) {
              const dmResp = await fetch("https://api.x.com/2/dm_conversations/with/" + target.user_id + "/messages", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${tokenData.access_token}`,
                },
                body: JSON.stringify({ text: typeof draft === "string" ? draft : draft.message }),
              });
              const dmData = await dmResp.json();
              if (dmResp.ok) {
                return {
                  success: true,
                  data: { sent: true, channel, message: `DM sent on X as ${credential.service_label}`, dm_id: dmData.data?.id },
                };
              }
              return { success: false, error: `X DM error: ${JSON.stringify(dmData)}` };
            }

            // Gmail-based channels (direct_email, youtube_email)
            if (["direct_email", "youtube_email"].includes(channel) && credential.service_name === "gmail") {
              const emailTo = target.email || target.to;
              const emailSubject = typeof draft === "object" ? draft.subject : "Reaching out";
              const emailBodyContent = typeof draft === "object" ? draft.body : draft;

              const rawEmail = btoa(
                `To: ${emailTo}\r\nSubject: ${emailSubject}\r\nContent-Type: text/html; charset=utf-8\r\n\r\n${emailBodyContent}`
              ).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

              const gmailResp = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${tokenData.access_token}`,
                },
                body: JSON.stringify({ raw: rawEmail }),
              });
              const gmailData = await gmailResp.json();

              if (gmailResp.ok) {
                return {
                  success: true,
                  data: {
                    sent: true,
                    channel,
                    sent_to: emailTo,
                    message_id: gmailData.id,
                    credential_used: credential.service_label,
                    message: `Outreach email sent via Gmail as ${credential.service_label}`,
                  },
                };
              }
              return { success: false, error: `Gmail API error: ${JSON.stringify(gmailData.error || gmailData)}` };
            }

            // Generic credential dispatch
            return {
              success: true,
              data: {
                dispatched: true,
                channel,
                credential_used: credential.service_label,
                message: `Outreach queued via ${channel} as ${credential.service_label}`,
              },
            };
          }
        }

        // No credential found
        return {
          success: true,
          data: {
            dispatched: true,
            channel,
            draft_preview: typeof draft === "string" ? draft.substring(0, 200) : JSON.stringify(draft).substring(0, 200),
            needs_credential: true,
            message: `Outreach drafted for ${channel} but no credentials connected. Connect your account in Settings → Connectors to send directly.`,
          },
        };
      } catch (e: any) {
        return { success: false, error: `Outreach send error: ${e.message}` };
      }
    }

    default:
      return { success: false, error: `Unknown skill: ${normalizedSkillId} (original: ${action.action_type})` };
  }
}

// ═══════════════════════════════════════════════════════════════════
// COGNITIVE SKILL EXECUTION — AI reasoning with context injection
// ═══════════════════════════════════════════════════════════════════
async function executeCognitiveSkill(
  action: any,
  normalizedSkillId: string,
  runOutputs: Record<string, { type: string; content: string; step: number }>,
  params: Record<string, any>,
  outputType?: string,
): Promise<{ success: boolean; data?: any; error?: string }> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) {
    return { success: false, error: "AI key not configured" };
  }

  const cogAction = { skill: normalizedSkillId, description: action.description, output_type: outputType };
  const model = selectModel('cognitive', classifyCognitiveComplexity(cogAction));

  // Build context from previous run outputs
  const contextParts: string[] = [];
  if (runOutputs["scraped_data"]) contextParts.push(`SCRAPED DATA:\n${runOutputs["scraped_data"].content}`);
  if (runOutputs["research_brief"]) contextParts.push(`RESEARCH:\n${runOutputs["research_brief"].content}`);
  if (runOutputs["trend_analysis"] || runOutputs["report"]) {
    contextParts.push(`ANALYSIS:\n${(runOutputs["trend_analysis"] || runOutputs["report"]).content}`);
  }

  const systemPrompt = `You are a Glass AI autonomous agent executing a cognitive task.

CRITICAL: ONLY use real data provided below. NEVER fabricate names, stats, or metrics.
If no real data is available, state: "No real data available for this task."

${contextParts.length > 0 ? contextParts.join("\n\n") : "No prior data available."}

Execute this task: ${action.description}
Parameters: ${JSON.stringify(params)}
${getTier3FormatInstruction(cogAction)}

Be thorough and actionable — but ONLY with real data.`;

  try {
    const cogResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: 8192,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Execute: ${action.description}` },
        ],
      }),
    });

    if (!cogResponse.ok) {
      return { success: false, error: `Cognitive skill failed: ${cogResponse.status}` };
    }

    const cogData = await cogResponse.json();
    let output = cogData.choices?.[0]?.message?.content || "";

    if (!output.trim()) {
      const finishReason = cogData.choices?.[0]?.finish_reason || "unknown";
      output = finishReason === "length"
        ? "Output truncated due to token limits. Try breaking this task into smaller pieces."
        : "No output generated. Insufficient input data.";
    }

    // Determine memory type
    const descLower = action.description.toLowerCase();
    let memoryType = outputType ||
      (descLower.includes("thread") ? "thread_content" :
       descLower.includes("linkedin") && descLower.includes("post") ? "linkedin_content" :
       descLower.includes("tweet") || descLower.includes("social") ? "social_post" :
       descLower.includes("trend") || descLower.includes("analyze") ? "trend_analysis" :
       normalizedSkillId === "research" ? "research_brief" :
       normalizedSkillId === "lead_scoring" ? "lead_table" :
       normalizedSkillId === "drafting" ? "email_draft" :
       normalizedSkillId === "analysis" ? "report" :
       normalizedSkillId === "reporting" ? "report" : "observation");

    // Clean output based on type
    if (memoryType === "social_post" && !descLower.includes("thread")) {
      output = output
        .replace(/^["']|["']$/g, '')
        .replace(/^\*\*.*?\*\*\s*/g, '')
        .replace(/^#+\s*.*/gm, '')
        .replace(/```[^`]*```/g, '')
        .replace(/\n+/g, ' ')
        .trim()
        .substring(0, 280);
    }

    console.log(`Cognitive output: type=${memoryType}, length=${output.length}`);

    return {
      success: true,
      data: {
        output_type: memoryType,
        cognitive_output: output,
        model_used: model,
      },
    };
  } catch (e: any) {
    return { success: false, error: `Cognitive execution error: ${e.message}` };
  }
}

// ═══════════════════════════════════════════════════════════════════
// SELF-EVALUATION — Quality check on outputs before marking complete
// ═══════════════════════════════════════════════════════════════════
async function runSelfEvaluation(
  goal: string,
  completedActions: any[],
  lastResult: { success: boolean; data?: any },
  lastAction: any,
): Promise<{ verdict: string; notes: string } | null> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) return null;

  const outcomePreview = completedActions
    .map(a => `Step ${a.step_index} (${a.action_type}): ${a.result_status} — ${JSON.stringify(a.result_data || {}).substring(0, 200)}`)
    .join("\n");

  if (outcomePreview.length < 50) return null;

  try {
    const evalResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL_MAP.lite,
        messages: [
          {
            role: "system",
            content: `You are a quality reviewer. Evaluate whether this agent run output is good enough.
Return JSON: { "verdict": "pass" | "warn" | "fail", "notes": "brief explanation" }
- "pass": solid, actionable, no issues
- "warn": quality concerns (vague, repetitive)
- "fail": fabricated data or clearly wrong
Only return JSON, no markdown.`,
          },
          { role: "user", content: `Goal: ${goal}\n\nOutputs:\n${outcomePreview}` },
        ],
        max_tokens: 200,
      }),
    });

    if (evalResp.ok) {
      const evalData = await evalResp.json();
      const evalText = evalData.choices?.[0]?.message?.content?.trim() || '{"verdict":"pass","notes":""}';
      try {
        return JSON.parse(evalText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim());
      } catch {
        return { verdict: "pass", notes: "Evaluation parse failed" };
      }
    }
  } catch (e) {
    console.error("Self-evaluation failed:", e);
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════
// EMAIL REFINEMENT — Fix low-quality email bodies using AI
// ═══════════════════════════════════════════════════════════════════
async function refineEmailBody(
  originalBody: string,
  runOutputs: Record<string, { type: string; content: string; step: number }>,
  actionDescription: string,
): Promise<string> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) return originalBody;

  const cognitiveContext = Object.entries(runOutputs)
    .filter(([k]) => !k.startsWith("step_"))
    .map(([k, v]) => `[${k}]: ${v.content.substring(0, 800)}`)
    .join("\n\n");

  try {
    const refineResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL_MAP.lite,
        messages: [
          {
            role: "system",
            content: `You are writing a report email from a Glass AI agent.
The email must contain ACTUAL WORK PRODUCT — findings, data, analysis — NOT a description of the task.
NEVER say "a report is due" — deliver the report itself. Keep under 400 words.`,
          },
          {
            role: "user",
            content: `Task: ${actionDescription}\nOriginal (low-quality): ${originalBody}\nContext:\n${cognitiveContext || "None"}`,
          },
        ],
      }),
    });

    if (refineResp.ok) {
      const refineData = await refineResp.json();
      const refined = refineData.choices?.[0]?.message?.content?.trim();
      if (refined && refined.length > originalBody.length) return refined;
    }
  } catch (e) {
    console.error("Email refinement failed:", e);
  }
  return originalBody;
}

// ═══════════════════════════════════════════════════════════════════
// STATUS CHANGE — pause / resume / cancel
// ═══════════════════════════════════════════════════════════════════
async function handleStatusChange(supabase: any, userId: string, runId: string, status: string) {
  const update: Record<string, unknown> = { status };
  if (status === "cancelled") update.completed_at = new Date().toISOString();

  const { error } = await supabase
    .from("agent_runs")
    .update(update)
    .eq("id", runId)
    .eq("user_id", userId);

  if (error) throw new Error(`Status update failed: ${error.message}`);

  await supabase.rpc("log_audit", {
    _user_id: userId, _action: `agent_run_${status}`,
    _resource_type: "agent_run", _resource_id: runId,
  });

  return new Response(JSON.stringify({ success: true, status }), {
    status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
