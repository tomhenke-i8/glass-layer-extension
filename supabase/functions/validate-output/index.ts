// Glass AI — Output Validation Gate
// Lightweight review gate that scores AI output against its original spec
// before returning it to the user. Implements the Superpowers "two-stage review"
// pattern: compliance check (did it follow the plan?) + quality check (is it good?).
//
// Called after any generate-* function produces output. Returns a validation
// score and optionally flags sections that need improvement.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface ValidationRequest {
  output: string;                    // The AI-generated content to validate
  skill_id?: string;                 // Which planning skill was used
  task_id?: string;                  // Task template ID for performance tracking
  verification_criteria?: string[];  // Custom criteria (overrides skill defaults)
  dimensions?: string[];             // Expected dimensions in the output
  auto_fix?: boolean;                // If true, attempt to fix issues inline
  source_function?: string;          // Which edge function produced this output
  error_context?: ErrorDiagnostic;   // Structured debugging context for failures
}

// ─── Structured Debugging Methodology ───────────────────────────────────────
interface ErrorDiagnostic {
  problem_statement?: string;        // Step 1: What is expected vs what happened
  hypotheses?: string[];             // Step 2: Ranked likely causes
  isolation_result?: string;         // Step 3: Where the failure was narrowed to
  verified_cause?: string;           // Step 4: Confirmed root cause
  fix_applied?: string;              // Step 5: What minimal fix was applied
  test_result?: string;              // Step 6: Did the fix work?
  prevention?: string[];             // Step 7: Safeguards for the future
}

interface DiagnosticReport {
  methodology_phase: string;         // Which debugging phase detected the issue
  root_cause_category: string;       // "data" | "logic" | "integration" | "config" | "unknown"
  confidence: number;                // 0-1 how confident in the diagnosis
  recommended_actions: string[];     // What to do next
  pattern_hash?: string;             // For deduplication of recurring issues
}

interface ValidationResult {
  overall_score: number;             // 0-100
  passed: boolean;                   // true if score >= threshold
  compliance: ComplianceResult;      // Did it follow the plan?
  quality: QualityResult;            // Is the output high quality?
  flags: ValidationFlag[];           // Specific issues found
  improved_output?: string;          // If auto_fix was true and issues were found
  diagnostic?: DiagnosticReport;     // Structured debugging analysis (when errors detected)
}

interface ComplianceResult {
  dimensions_covered: number;
  dimensions_expected: number;
  criteria_met: number;
  criteria_total: number;
  missing_dimensions: string[];
  failed_criteria: string[];
}

interface QualityResult {
  evidence_density: number;          // 0-100: ratio of claims with evidence
  specificity_score: number;         // 0-100: actionable vs generic advice
  quantification_rate: number;       // 0-100: % of recommendations with numbers
  structure_score: number;           // 0-100: markdown structure quality
}

interface ValidationFlag {
  severity: "critical" | "warning" | "info";
  category: string;
  message: string;
  location?: string;                 // Approximate section where issue was found
}

// ─── Validation Logic (runs locally, no AI call needed) ─────────────────────

function validateCompliance(
  output: string,
  dimensions: string[],
  criteria: string[],
): ComplianceResult {
  const outputLower = output.toLowerCase();

  // Check dimension coverage by looking for key terms from each dimension
  const coveredDimensions = dimensions.filter(dim => {
    const keywords = dim
      .replace(/\(.*?\)/g, "")     // Remove parentheticals
      .split(/[\s,&]+/)
      .filter(w => w.length > 3)
      .map(w => w.toLowerCase());
    // Dimension is "covered" if at least 40% of its keywords appear
    const found = keywords.filter(kw => outputLower.includes(kw));
    return found.length >= Math.ceil(keywords.length * 0.4);
  });

  const missingDimensions = dimensions.filter(d => !coveredDimensions.includes(d));

  // Check verification criteria
  const criteriaResults = criteria.map(criterion => {
    const criterionLower = criterion.toLowerCase();

    // Evidence-based checks
    if (criterionLower.includes("evidence") || criterionLower.includes("cite") || criterionLower.includes("reference")) {
      // Look for patterns that indicate evidence: numbers, URLs, quotes, "according to"
      const evidencePatterns = /\d+%|\$[\d,]+|\d+\.\d+|according to|data shows|research|study|benchmark|p75|median|average/gi;
      const matches = output.match(evidencePatterns);
      return (matches?.length || 0) >= 3;
    }

    // Quantification checks
    if (criterionLower.includes("quantif") || criterionLower.includes("impact") || criterionLower.includes("estimate")) {
      const quantPatterns = /\$[\d,]+|\d+%|\d+x|\d+ (?:hours?|days?|minutes?|seconds?)|increase|decrease|save|reduce|improve by/gi;
      const matches = output.match(quantPatterns);
      return (matches?.length || 0) >= 2;
    }

    // Specificity checks
    if (criterionLower.includes("specific") || criterionLower.includes("actionable") || criterionLower.includes("concrete")) {
      // Look for imperative/actionable language
      const actionPatterns = /\b(?:implement|add|change|replace|remove|update|create|install|configure|set|move|increase|decrease|test|measure|track)\b/gi;
      const matches = output.match(actionPatterns);
      return (matches?.length || 0) >= 5;
    }

    // Default: check if the criterion's key concepts appear in output
    const keyTerms = criterion
      .split(/[\s,]+/)
      .filter(w => w.length > 4)
      .map(w => w.toLowerCase());
    const found = keyTerms.filter(t => outputLower.includes(t));
    return found.length >= Math.ceil(keyTerms.length * 0.3);
  });

  const metCriteria = criteriaResults.filter(Boolean).length;
  const failedCriteria = criteria.filter((_, i) => !criteriaResults[i]);

  return {
    dimensions_covered: coveredDimensions.length,
    dimensions_expected: dimensions.length,
    criteria_met: metCriteria,
    criteria_total: criteria.length,
    missing_dimensions: missingDimensions,
    failed_criteria: failedCriteria,
  };
}

function validateQuality(output: string): QualityResult {
  const lines = output.split("\n").filter(l => l.trim().length > 0);
  const totalSentences = output.split(/[.!?]+/).filter(s => s.trim().length > 10).length;

  // Evidence density: ratio of sentences containing data/citations
  const evidencePatterns = /\d+%|\$[\d,]+|\d+\.\d+|according to|data shows|research|benchmark|p75|median|survey|study/gi;
  const evidenceMatches = output.match(evidencePatterns) || [];
  const evidenceDensity = Math.min(100, Math.round((evidenceMatches.length / Math.max(totalSentences, 1)) * 100));

  // Specificity: ratio of actionable vs vague language
  const vaguePatterns = /\b(?:consider|maybe|possibly|might want to|could potentially|it seems|generally|typically|often|sometimes|usually)\b/gi;
  const actionPatterns = /\b(?:implement|add|change|replace|remove|update|create|install|configure|set up|integrate|deploy|migrate)\b/gi;
  const vagueCount = (output.match(vaguePatterns) || []).length;
  const actionCount = (output.match(actionPatterns) || []).length;
  const specificityScore = Math.min(100, Math.round((actionCount / Math.max(actionCount + vagueCount, 1)) * 100));

  // Quantification: % of recommendations with numbers
  const recommendations = output.match(/(?:recommend|suggest|should|must|need to|action item|next step)[^.!?]*/gi) || [];
  const quantifiedRecs = recommendations.filter(r => /\d/.test(r));
  const quantificationRate = recommendations.length > 0
    ? Math.round((quantifiedRecs.length / recommendations.length) * 100)
    : 50; // neutral if no explicit recommendations found

  // Structure: presence of headers, lists, sections
  const hasH1 = /^#\s/m.test(output);
  const hasH2 = /^##\s/m.test(output);
  const hasLists = /^[-*]\s/m.test(output) || /^\d+\.\s/m.test(output);
  const hasSections = (output.match(/^##/gm) || []).length;
  const structureScore = Math.min(100,
    (hasH1 ? 15 : 0) +
    (hasH2 ? 20 : 0) +
    (hasLists ? 20 : 0) +
    Math.min(45, hasSections * 9)
  );

  return {
    evidence_density: evidenceDensity,
    specificity_score: specificityScore,
    quantification_rate: quantificationRate,
    structure_score: structureScore,
  };
}

function generateFlags(
  compliance: ComplianceResult,
  quality: QualityResult,
  output: string,
): ValidationFlag[] {
  const flags: ValidationFlag[] = [];

  // Compliance flags
  if (compliance.missing_dimensions.length > 0) {
    flags.push({
      severity: compliance.missing_dimensions.length > compliance.dimensions_expected / 2 ? "critical" : "warning",
      category: "completeness",
      message: `Missing ${compliance.missing_dimensions.length}/${compliance.dimensions_expected} required dimensions: ${compliance.missing_dimensions.map(d => d.split("(")[0].trim()).join(", ")}`,
    });
  }

  if (compliance.failed_criteria.length > 0) {
    compliance.failed_criteria.forEach(criterion => {
      flags.push({
        severity: "warning",
        category: "compliance",
        message: `Verification criterion not met: "${criterion.substring(0, 80)}..."`,
      });
    });
  }

  // Quality flags
  if (quality.evidence_density < 20) {
    flags.push({
      severity: "critical",
      category: "evidence",
      message: "Very low evidence density — output relies heavily on unsupported claims",
    });
  } else if (quality.evidence_density < 40) {
    flags.push({
      severity: "warning",
      category: "evidence",
      message: "Low evidence density — consider adding more data points and citations",
    });
  }

  if (quality.specificity_score < 30) {
    flags.push({
      severity: "warning",
      category: "specificity",
      message: "Output uses too much vague language — recommendations should be concrete and actionable",
    });
  }

  if (quality.quantification_rate < 25) {
    flags.push({
      severity: "warning",
      category: "quantification",
      message: "Few recommendations include quantified impact — add numbers, percentages, or time estimates",
    });
  }

  if (quality.structure_score < 40) {
    flags.push({
      severity: "info",
      category: "structure",
      message: "Output could benefit from better markdown structure (headers, lists, sections)",
    });
  }

  // Content checks
  if (output.length < 500) {
    flags.push({
      severity: "warning",
      category: "depth",
      message: "Output seems too brief for a thorough analysis — consider expanding key sections",
    });
  }

  // Check for hallucination red flags
  const hallucination_patterns = /(?:studies show|research indicates|experts agree|it is well known|statistics show)\b/gi;
  const hallucination_matches = output.match(hallucination_patterns) || [];
  if (hallucination_matches.length > 3) {
    flags.push({
      severity: "warning",
      category: "hallucination-risk",
      message: `Found ${hallucination_matches.length} vague citation patterns ("studies show", "experts agree") — replace with specific sources`,
    });
  }

  return flags;
}

// ─── Structured Diagnostic Engine ───────────────────────────────────────────
function runDiagnostics(
  output: string,
  compliance: ComplianceResult,
  quality: QualityResult,
  flags: ValidationFlag[],
  errorContext?: ErrorDiagnostic,
): DiagnosticReport | undefined {
  const criticalFlags = flags.filter(f => f.severity === "critical");
  
  // Only generate diagnostic if there are real problems
  if (criticalFlags.length === 0 && !errorContext) return undefined;

  // Step 1-2: Understand & Hypothesize
  const hypotheses: string[] = [];
  const actions: string[] = [];
  let rootCategory: string = "unknown";
  let confidence = 0.5;

  // Data issues
  if (quality.evidence_density < 15) {
    hypotheses.push("Output lacks evidence — source data may be insufficient or model hallucinated");
    rootCategory = "data";
    confidence = 0.7;
    actions.push("Re-run with explicit evidence requirements in the prompt");
  }

  // Logic issues
  if (compliance.dimensions_covered < compliance.dimensions_expected * 0.3) {
    hypotheses.push("Output missed most required dimensions — prompt may not have conveyed the spec");
    rootCategory = "logic";
    confidence = 0.8;
    actions.push("Verify planning-context returns correct dimensions for this skill_id");
  }

  // Integration issues
  if (quality.specificity_score < 20 && quality.evidence_density < 20) {
    hypotheses.push("Both specificity and evidence are critically low — the generation function may have failed silently");
    rootCategory = "integration";
    confidence = 0.6;
    actions.push("Check source function logs for errors or truncated responses");
  }

  // Config issues
  if (compliance.criteria_total === 0 && compliance.dimensions_expected === 0) {
    hypotheses.push("No verification criteria or dimensions were provided — planning-context may be misconfigured");
    rootCategory = "config";
    confidence = 0.9;
    actions.push("Ensure skill_id maps to a valid planning template with criteria");
  }

  // Incorporate external error context if provided
  if (errorContext?.verified_cause) {
    hypotheses.unshift(`Caller-verified cause: ${errorContext.verified_cause}`);
    confidence = Math.max(confidence, 0.85);
  }
  if (errorContext?.prevention) {
    actions.push(...errorContext.prevention);
  }

  // Generate pattern hash for deduplication
  const patternInput = `${rootCategory}:${criticalFlags.map(f => f.category).sort().join(",")}`;
  let hash = 0;
  for (let i = 0; i < patternInput.length; i++) {
    const char = patternInput.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }

  return {
    methodology_phase: criticalFlags.length > 0 ? "isolate" : "verify",
    root_cause_category: rootCategory,
    confidence,
    recommended_actions: actions,
    pattern_hash: `diag_${Math.abs(hash).toString(36)}`,
  };
}

function calculateOverallScore(compliance: ComplianceResult, quality: QualityResult): number {
  // Compliance: 40% weight
  const compDimensionScore = compliance.dimensions_expected > 0
    ? (compliance.dimensions_covered / compliance.dimensions_expected) * 100
    : 100;
  const compCriteriaScore = compliance.criteria_total > 0
    ? (compliance.criteria_met / compliance.criteria_total) * 100
    : 100;
  const complianceScore = (compDimensionScore + compCriteriaScore) / 2;

  // Quality: 60% weight
  const qualityScore = (
    quality.evidence_density * 0.3 +
    quality.specificity_score * 0.3 +
    quality.quantification_rate * 0.2 +
    quality.structure_score * 0.2
  );

  return Math.round(complianceScore * 0.4 + qualityScore * 0.6);
}

// ─── Main Handler ───────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Auth — try to get user for score persistence
    const authHeader = req.headers.get("Authorization") || "";
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await userClient.auth.getUser();

    const body: ValidationRequest = await req.json();
    const { output, skill_id, verification_criteria, dimensions, source_function, task_id, error_context } = body;

    if (!output) {
      return new Response(
        JSON.stringify({ success: false, error: "output is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // If skill_id provided, fetch its criteria; otherwise use custom ones
    let effectiveCriteria = verification_criteria || [];
    let effectiveDimensions = dimensions || [];

    if (skill_id && (!verification_criteria || !dimensions)) {
      try {
        const planningUrl = `${supabaseUrl}/functions/v1/planning-context`;
        const planningRes = await fetch(planningUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${anonKey}`,
          },
          body: JSON.stringify({ skill_id }),
        });
        const planningData = await planningRes.json();
        if (planningData.success) {
          effectiveCriteria = verification_criteria || planningData.verification_checklist || [];
          effectiveDimensions = dimensions || planningData.dimensions || [];
        }
      } catch (e) {
        console.warn("[validate-output] Could not fetch planning context:", e.message);
      }
    }

    // Run validation
    const compliance = validateCompliance(output, effectiveDimensions, effectiveCriteria);
    const quality = validateQuality(output);
    const flags = generateFlags(compliance, quality, output);
    const overallScore = calculateOverallScore(compliance, quality);
    const passed = overallScore >= 60;

    // Run structured diagnostics on failures
    const diagnostic = runDiagnostics(output, compliance, quality, flags, error_context);

    const result: ValidationResult = {
      overall_score: overallScore,
      passed,
      compliance,
      quality,
      flags,
      diagnostic,
    };

    // ─── Persist score to skill_performance (fire-and-forget) ───
    if (user && (task_id || skill_id || source_function)) {
      const adminClient = createClient(supabaseUrl, serviceKey);
      adminClient.from("skill_performance").insert({
        user_id: user.id,
        task_id: task_id || source_function || "unknown",
        skill_id: skill_id || null,
        source_function: source_function || null,
        overall_score: overallScore,
        passed,
        evidence_density: quality.evidence_density,
        specificity_score: quality.specificity_score,
        quantification_rate: quality.quantification_rate,
        structure_score: quality.structure_score,
        dimensions_covered: compliance.dimensions_covered,
        dimensions_expected: compliance.dimensions_expected,
        criteria_met: compliance.criteria_met,
        criteria_total: compliance.criteria_total,
        flags_count: flags.length,
        execution_context: {
          flags: flags.map(f => ({ severity: f.severity, category: f.category })),
          diagnostic: diagnostic ? {
            root_cause_category: diagnostic.root_cause_category,
            confidence: diagnostic.confidence,
            pattern_hash: diagnostic.pattern_hash,
            methodology_phase: diagnostic.methodology_phase,
          } : undefined,
        },
      }).then(({ error }) => {
        if (error) console.warn("[validate-output] Failed to persist score:", error.message);
        else console.log("[validate-output] Score persisted to skill_performance");
      });
    }

    console.log(`[validate-output] Score: ${overallScore}/100 | Passed: ${passed} | Source: ${source_function || "unknown"} | Flags: ${flags.length}`);

    return new Response(JSON.stringify({ success: true, validation: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[validate-output] Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
