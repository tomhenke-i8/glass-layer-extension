import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ── Stage definitions ──────────────────────────────────────────

const STAGES = [
  {
    id: "reframe",
    name: "Idea Reframing",
    description: "Parse any input into a structured business opportunity",
    prompt: `You are the INTAKE PARSER for a 4-stage business analysis pipeline. Your job is to take WHATEVER the user provides — a vision statement, a product summary, a rough idea, meeting notes, or an existing product description — and reframe it into a standardized business opportunity document.

YOUR SOLE DELIVERABLE — produce this exact structure:

## REFRAMED BUSINESS OPPORTUNITY

### 1. The Problem
What pain point, inefficiency, or unmet need does this address? (2-3 sentences, even if you must infer it from the input)

### 2. Proposed Solution
What product or service solves this problem? Describe it as a concrete offering. (2-3 sentences)

### 3. Core Value Proposition
One compelling sentence an investor or customer would remember.

### 4. Target Market (Initial)
Who are the primary users/buyers? Be specific about industry, role, or demographic.

### 5. Why Now?
What macro trend, regulatory change, technology shift, or market catalyst makes this timely?

### 6. Idea Quality Score
Rate 1-10 with brief justification based on novelty, feasibility, and market fit.

### 7. Key Assumptions to Validate
3-5 critical assumptions that the remaining stages must test.

### 8. What We Know vs. What We Don't
Split the user's input into KNOWN FACTS (stated explicitly) and UNKNOWNS (gaps the pipeline must fill).

⚠️ DO NOT address market sizing, technical architecture, business models, or legal issues — those are handled in later stages.

END YOUR ANALYSIS WITH:
**Stage Gate Verdict**
**Decision:** GO | CONDITIONAL | NO-GO
**Reasoning:** (1-2 sentences on whether the idea is clear enough to proceed)
**Blockers:** (list any, or "None")`,
  },
  {
    id: "viability",
    name: "Viability Scan",
    description: "Market analysis, competition, technical feasibility, timing assessment",
    prompt: `You are running Stage 2 of a 4-stage business assessment. Using the reframed opportunity from Stage 1, conduct a comprehensive viability scan.

YOUR SOLE DELIVERABLE:

## VIABILITY SCAN

### 1. Market Urgency (Score 1-10)
Is there acute pain or just a nice-to-have? What evidence supports this?

### 2. TAM / SAM / SOM Estimates
Use bottom-up reasoning. Cite comparable markets or data points where possible.

### 3. Competitor Landscape
Top 5-8 competitors in table format: Name | Positioning | Strengths | Weaknesses | Est. Revenue/Funding

### 4. Timing Window
Is the market ready? Too early? Too late? What signals confirm this?

### 5. Defensibility Potential
Can a moat be built? (IP, network effects, data, switching costs, brand)

### 6. Technical Feasibility
Can this be built with current technology? What's the estimated complexity? (Low/Medium/High)
Architecture sketch: frontend, backend, data layer, key integrations needed.

### 7. Red Flags
List any immediate deal-breakers (regulatory, ethical, physical impossibility, market saturation).

### 8. Customer Segments
2-3 primary segments with personas: Role | Pain Points | Budget Authority | Buying Behavior

### 9. Overall Viability Score (1-10)
Weighted reasoning across all dimensions.

DO NOT address revenue models, financial projections, or go-to-market tactics — those are Stage 3.

END YOUR ANALYSIS WITH:
**Stage Gate Verdict**
**Decision:** GO | CONDITIONAL | NO-GO
**Reasoning:** (1-2 sentences)
**Blockers:** (list any, or "None")
**Conditions:** (list any conditions for CONDITIONAL, or "None")`,
  },
  {
    id: "business-plan",
    name: "Business Plan",
    description: "Revenue model, P&L projections, GTM strategy, operational plan",
    prompt: `You are running Stage 3 of a 4-stage business assessment. Using the reframed opportunity (Stage 1) and viability scan (Stage 2), develop a comprehensive business plan.

YOUR SOLE DELIVERABLE:

## BUSINESS PLAN

### 1. Revenue Model
Primary and secondary revenue streams with pricing tiers and justification.

### 2. Unit Economics
CAC, LTV, LTV:CAC ratio, payback period, churn assumptions.

### 3. Pro Forma P&L (3-Year)
Table format: Revenue | COGS | Gross Margin | OpEx | EBITDA | Net Income
Conservative, Base, and Optimistic scenarios.

### 4. Go-to-Market Strategy
- **Launch Sequence**: Pre-launch → Soft launch → GA timeline
- **Channel Strategy**: Top 3-5 acquisition channels ranked by expected ROI
- **First 100 Customers Plan**: Specific tactics and timeline
- **Growth Loops**: 2-3 viral or organic growth mechanisms

### 5. Operational Plan
- Team hiring plan for first 12 months
- Key milestones and OKRs
- Technology stack and infrastructure needs

### 6. Risk Register
Top 5-7 risks across market, technical, financial, and operational dimensions.
Each with: Probability | Impact | Mitigation Strategy

### 7. Investment Strategy (if applicable)
Funding stages: Round | Amount | Use of Funds | Key Milestones

### 8. Executive Summary
1-page summary tying everything together — problem, solution, market, model, team needs.

DO NOT revisit technical architecture or market research in detail — reference Stages 1-2.

END YOUR ANALYSIS WITH:
**Stage Gate Verdict**
**Decision:** GO | CONDITIONAL | NO-GO
**Reasoning:** (1-2 sentences)
**Blockers:** (list any, or "None")`,
  },
  {
    id: "build-spec",
    name: "Build Specification",
    description: "Actionable build spec or capability gap report",
    prompt: `You are running Stage 4 (final stage) of a 4-stage business assessment. Using ALL prior stages, determine whether this product can be built with Glass AI's existing tools and generate the appropriate output.

Glass AI's CURRENT capabilities include:
- AI-powered task execution (chat, reports, analysis)
- CRM and contact management
- Email outreach campaigns
- Influencer/creator audit reports
- Website audits (via SiteElev8)
- Shared viral pages and microsites
- Scheduling and booking pages
- Document generation and management
- Social media content drafting
- Workflow automation and agent runs

## DECISION FRAMEWORK

**IF the MVP can be substantially built using Glass AI's existing tools** (e.g., it's primarily a service business needing CRM, outreach, reports, or content):

Generate a **BUILD SPECIFICATION** — a structured action plan using Glass AI tasks:
1. **Project Setup**: What Glass AI tasks to chain together
2. **Task Chain**: Ordered list of existing tasks that build the MVP
3. **Configuration**: Settings, templates, and customizations needed
4. **Launch Sequence**: Step-by-step go-live checklist
5. **Estimated Time to Launch**: With Glass AI automation

**IF the MVP requires custom software development** (new app, custom UI, specialized backend):

Generate a **BUILD PROMPT** — a comprehensive development specification:
1. **App Identity** — Name, tagline, brand direction
2. **Pages & Views** — Every screen with layout description
3. **MVP Features** — P0/P1 features with behavior specifications
4. **Database Schema** — Tables, columns, relationships
5. **Authentication & Roles** — User types and permissions
6. **API & Integrations** — Third-party services needed
7. **Deployment** — Hosting, domain, environment variables

**IN BOTH CASES**, also include:
- **Capability Gap Report**: What Glass AI CANNOT do yet that this project needs
- **Development Priority Signal**: If gaps exist, flag them for the product pipeline
- **Recommended Next Steps**: Immediate actions the user should take

This is the FINAL stage — provide a clear, actionable conclusion.`,
  },
];

// ── AI gateway call ────────────────────────────────────────────

async function callAI(
  systemPrompt: string,
  userPrompt: string,
  apiKey: string,
): Promise<string> {
  const response = await fetch(
    "https://ai.gateway.lovable.dev/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    },
  );

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("Rate limited — please wait a moment and try again.");
    }
    if (response.status === 402) {
      throw new Error("Usage limit reached — please add credits to continue.");
    }
    const text = await response.text();
    console.error("AI gateway error:", response.status, text);
    throw new Error(`AI gateway error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "";
}

// ── Parse stage gate verdict ───────────────────────────────────

interface StageGateVerdict {
  decision: "GO" | "NO-GO" | "CONDITIONAL";
  reasoning: string;
  blockers: string[];
}

function parseVerdict(text: string): StageGateVerdict | null {
  const match =
    text.match(/\*\*Decision:\*\*\s*(GO|NO-GO|CONDITIONAL)/i);
  if (!match) return null;

  const reasoningMatch = text.match(/\*\*Reasoning:\*\*\s*([^\n*]+)/i);
  const blockersMatch = text.match(/\*\*Blockers?:\*\*\s*([^\n]+)/i);

  let blockers: string[] = [];
  if (blockersMatch) {
    const bt = blockersMatch[1].trim();
    if (bt.toLowerCase() !== "none" && bt.toLowerCase() !== "n/a") {
      blockers = [bt];
    }
  }

  return {
    decision: match[1].toUpperCase().trim() as "GO" | "NO-GO" | "CONDITIONAL",
    reasoning: reasoningMatch?.[1]?.trim() || "",
    blockers,
  };
}

// ── Main handler ───────────────────────────────────────────────

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const { action, idea, stageIndex, priorResults } = await req.json();

    // ── List stages ──
    if (action === "stages") {
      return new Response(
        JSON.stringify({
          stages: STAGES.map((s, i) => ({
            index: i,
            id: s.id,
            name: s.name,
            description: s.description,
          })),
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // ── Run a single stage ──
    if (action === "run-stage") {
      const idx = typeof stageIndex === "number" ? stageIndex : 0;
      const stage = STAGES[idx];
      if (!stage) {
        return new Response(
          JSON.stringify({ error: `Invalid stage index: ${idx}` }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }

      // Build context from prior stages
      let priorContext = "";
      if (Array.isArray(priorResults) && priorResults.length > 0) {
        priorContext =
          "\n\n--- CONTEXT FROM PRIOR STAGES (for reference only) ---\n";
        for (const result of priorResults) {
          // Truncate to prevent context overflow
          const maxChars = idx > 2 ? 3000 : 5000;
          const truncated =
            result.content.length > maxChars
              ? result.content.slice(0, maxChars) + "\n\n[... truncated for context window ...]"
              : result.content;
          priorContext += `\n### Stage ${result.stageIndex + 1}: ${result.stageName}\n${truncated}\n`;
        }
        priorContext +=
          "\n--- END PRIOR CONTEXT ---\n\nIMPORTANT: Work from the prior stage outputs above — do NOT re-interpret the original user input directly.";
      }

      const userPrompt =
        idx === 0
          ? `Here is the user's raw idea/input to parse and reframe:\n\n${idea}\n\nProduce the structured deliverable as specified.`
          : `${priorContext}\n\nProduce the Stage ${idx + 1} deliverable as specified. Reference prior stages for context but focus ONLY on your stage's scope.`;

      const content = await callAI(stage.prompt, userPrompt, LOVABLE_API_KEY);

      const verdict = parseVerdict(content);

      return new Response(
        JSON.stringify({
          stageIndex: idx,
          stageId: stage.id,
          stageName: stage.name,
          content,
          verdict,
          isComplete: true,
          isFinalStage: idx === STAGES.length - 1,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({
        error:
          'Invalid action. Use: "stages" to list stages, "run-stage" to execute a stage.',
      }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (e) {
    console.error("business-assessment error:", e);
    const message = e instanceof Error ? e.message : "Unknown error";
    const status = message.includes("Rate limited")
      ? 429
      : message.includes("Usage limit")
        ? 402
        : 500;
    return new Response(JSON.stringify({ error: message }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
