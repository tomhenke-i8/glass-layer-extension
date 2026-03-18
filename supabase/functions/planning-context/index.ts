// Glass AI — Planning Context Loader
// Provides structured "skills" (planning templates) that analysis edge functions
// read before generating output. Enforces the Superpowers methodology:
// spec-refinement → planning → sub-agent dimensions → review gates.
//
// Usage: Other edge functions call this internally or it can be invoked directly
// to retrieve the planning context for a given task type.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

// ─── Skills Registry ────────────────────────────────────────────────────────
// Each skill is a structured planning template that enforces disciplined output.
// Edge functions request a skill by type and receive the full planning context
// to prepend to their AI prompts.

interface Skill {
  id: string;
  name: string;
  description: string;
  planning_prompt: string;
  required_dimensions: string[];
  verification_criteria: string[];
  output_format: string;
}

const SKILLS: Record<string, Skill> = {
  "website-audit": {
    id: "website-audit",
    name: "Website Audit Intelligence",
    description: "Structured analysis of website performance, UX, and conversion potential",
    planning_prompt: `You are conducting a structured website audit. Before generating any analysis:

## Phase 1: Spec Refinement
- Identify the website's primary business model (e-commerce, SaaS, services, media, nonprofit)
- Determine the target audience and their likely intent signals
- Establish 3-5 measurable KPIs relevant to this business type

## Phase 2: Implementation Plan
For each dimension below, you MUST:
1. State what you're measuring and why it matters for THIS specific business
2. Cite specific evidence from the page data (URLs, text, metrics)
3. Compare against industry benchmarks where available
4. Provide a concrete, actionable recommendation with expected impact

## Phase 3: Sub-Agent Dimensions
Analyze each dimension independently — do NOT let findings in one dimension bias another:`,
    required_dimensions: [
      "Technical Performance (Core Web Vitals, mobile responsiveness, accessibility)",
      "Content & SEO (keyword targeting, content depth, internal linking, meta optimization)",
      "Conversion Architecture (CTA placement, friction points, trust signals, form UX)",
      "Competitive Positioning (differentiation clarity, value proposition strength)",
      "Revenue Impact (quantify each finding as estimated monthly revenue effect)",
    ],
    verification_criteria: [
      "Every claim must reference specific page evidence or external benchmark data",
      "No recommendation without a quantified impact estimate",
      "Technical scores must cite actual metrics, not impressions",
      "Competitive claims must reference at least one named competitor or industry standard",
      "Revenue projections must show calculation methodology",
    ],
    output_format: "structured-markdown-with-scores",
  },

  "creator-audit": {
    id: "creator-audit",
    name: "Creator Intelligence Report",
    description: "Deep analysis of content creator channels for brand partnerships",
    planning_prompt: `You are conducting a creator intelligence audit. Before generating any analysis:

## Phase 1: Spec Refinement
- Identify the creator's primary platform(s) and content vertical
- Determine their audience demographic signals from available data
- Establish baseline metrics (subscriber count, posting frequency, engagement patterns)

## Phase 2: Implementation Plan
For each dimension, you MUST:
1. Ground every claim in observable data (video titles, view counts, posting dates)
2. Calculate derived metrics (engagement rate, growth trajectory, content consistency)
3. Compare against vertical benchmarks (not generic "YouTube averages")
4. Provide sponsor-ready insights with specific brand category recommendations`,
    required_dimensions: [
      "Revenue Leak Analysis (sponsorship underpricing, publishing time mismatch, monetization gaps)",
      "Content Gap Analysis (trending topics competitors cover that this creator hasn't)",
      "Audience Quality Signals (engagement depth, comment sentiment, community health)",
      "Brand Safety & Fit Assessment (content tone, controversy risk, brand alignment)",
      "Growth Trajectory (velocity trends, platform algorithm alignment, expansion opportunities)",
    ],
    verification_criteria: [
      "Engagement rates must be calculated from actual visible metrics, not estimated",
      "Competitor references must name specific channels with comparable audience size",
      "Revenue estimates must cite industry CPM ranges for the specific vertical",
      "Growth claims must reference at least 3 data points showing a trend",
      "Brand recommendations must explain WHY the fit works, not just list names",
    ],
    output_format: "structured-markdown-with-scores",
  },

  "business-intelligence": {
    id: "business-intelligence",
    name: "Business Intelligence Analysis",
    description: "General-purpose business analysis with evidence-first methodology",
    planning_prompt: `You are conducting a business intelligence analysis. Before generating any output:

## Phase 1: Spec Refinement
- Clarify the exact question being answered and who will consume this analysis
- Identify what data is available vs what must be inferred (flag all inferences)
- Define success criteria: what would make this analysis actionable?

## Phase 2: Implementation Plan
Structure your analysis as a decision-support document:
1. Executive Summary (3 sentences max — finding, implication, recommended action)
2. Evidence Base (what data supports each finding)
3. Analysis (what the evidence means in context)
4. Recommendations (specific, prioritized, with effort/impact scoring)
5. Risks & Assumptions (what could invalidate these findings)`,
    required_dimensions: [
      "Market Context (industry trends, competitive landscape, timing factors)",
      "Operational Efficiency (process bottlenecks, automation opportunities, cost drivers)",
      "Growth Levers (highest-ROI opportunities ranked by feasibility)",
      "Risk Assessment (threats, dependencies, single points of failure)",
    ],
    verification_criteria: [
      "Every finding must be tagged as [DATA-BACKED] or [INFERRED] with confidence level",
      "Recommendations must include effort estimate (hours/days) and expected impact",
      "No generic advice — every recommendation must be specific to this business",
      "Risk assessment must include at least one mitigation strategy per identified risk",
    ],
    output_format: "executive-brief",
  },

  "email-campaign": {
    id: "email-campaign",
    name: "Email Campaign Intelligence",
    description: "Structured email campaign analysis and optimization",
    planning_prompt: `You are optimizing an email campaign. Before generating any recommendations:

## Phase 1: Spec Refinement
- Identify campaign type (cold outreach, nurture, transactional, re-engagement)
- Establish baseline metrics (open rate, reply rate, bounce rate, conversion rate)
- Define the specific goal (meetings booked, demos requested, purchases, engagement)

## Phase 2: Implementation Plan
Analyze each dimension with A/B test-ready specificity:
1. Every subject line recommendation must include a testable variant pair
2. Every copy change must explain the psychological principle it leverages
3. Timing recommendations must cite data about the target audience's behavior`,
    required_dimensions: [
      "Deliverability Health (sender reputation, authentication, bounce patterns)",
      "Subject Line Optimization (open rate drivers, personalization opportunities)",
      "Copy & CTA Analysis (clarity, urgency, value proposition, friction reduction)",
      "Sequence Architecture (timing, cadence, follow-up strategy, exit criteria)",
    ],
    verification_criteria: [
      "Open rate benchmarks must be specific to the industry and campaign type",
      "Every copy recommendation must include before/after examples",
      "Timing suggestions must account for timezone distribution of recipients",
      "Deliverability advice must reference specific technical checks (SPF, DKIM, DMARC)",
    ],
    output_format: "structured-markdown-with-scores",
  },

  "general": {
    id: "general",
    name: "General Analysis",
    description: "Default planning context for any AI-powered analysis",
    planning_prompt: `You are conducting an AI-powered analysis. Follow these quality gates:

## Mandatory Quality Standards
1. EVIDENCE OVER CLAIMS: Never state something without citing the source data
2. SPECIFICITY OVER GENERALITY: "Increase CTA contrast ratio to 4.5:1" not "improve your buttons"
3. QUANTIFY IMPACT: Every recommendation needs an estimated effect (%, $, time saved)
4. ACKNOWLEDGE UNCERTAINTY: Flag confidence levels — high/medium/low with reasoning
5. ACTIONABLE OUTPUTS: Every section must end with a concrete next step`,
    required_dimensions: [],
    verification_criteria: [
      "No unsupported claims — every assertion has evidence or is flagged as inference",
      "Recommendations are specific enough to act on without further clarification",
      "Output quality justifies the user's investment of time and attention",
    ],
    output_format: "markdown",
  },
};

// ─── Helper: Build full planning context ────────────────────────────────────
function buildPlanningContext(skillId: string, userContext?: Record<string, unknown>): {
  system_prompt_prefix: string;
  verification_checklist: string[];
  dimensions: string[];
} {
  const skill = SKILLS[skillId] || SKILLS["general"];

  let systemPrefix = `${skill.planning_prompt}\n\n`;

  if (skill.required_dimensions.length > 0) {
    systemPrefix += `## Required Analysis Dimensions\n`;
    skill.required_dimensions.forEach((dim, i) => {
      systemPrefix += `${i + 1}. ${dim}\n`;
    });
    systemPrefix += `\n`;
  }

  systemPrefix += `## Verification Checklist (MUST pass before output is finalized)\n`;
  skill.verification_criteria.forEach((criterion, i) => {
    systemPrefix += `- [ ] ${criterion}\n`;
  });

  if (userContext) {
    systemPrefix += `\n## User-Provided Context\n`;
    for (const [key, value] of Object.entries(userContext)) {
      systemPrefix += `- **${key}**: ${JSON.stringify(value)}\n`;
    }
  }

  return {
    system_prompt_prefix: systemPrefix,
    verification_checklist: skill.verification_criteria,
    dimensions: skill.required_dimensions,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { skill_id, context, list_skills } = await req.json();

    // List available skills
    if (list_skills) {
      const skillList = Object.values(SKILLS).map(s => ({
        id: s.id,
        name: s.name,
        description: s.description,
        dimensions: s.required_dimensions.length,
        verification_criteria: s.verification_criteria.length,
      }));
      return new Response(JSON.stringify({ success: true, skills: skillList }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build planning context for a specific skill
    const result = buildPlanningContext(skill_id || "general", context);

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[planning-context] Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
