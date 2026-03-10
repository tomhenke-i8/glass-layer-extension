import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = claimsData.claims.sub;
    const { text, context } = await req.json();

    if (!text || typeof text !== "string") {
      return new Response(JSON.stringify({ error: "text is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      // Fallback to regex-only if no API key
      const regexResult = regexRedact(text);
      return new Response(JSON.stringify(regexResult), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ML-based PII detection via Gemini Flash Lite
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content: `You are a PII/PHI detection and redaction engine. Analyze the input text and identify ALL personally identifiable information (PII) and protected health information (PHI).

Categories to detect:
- PERSON_NAME: Full names, first/last names
- SSN: Social Security Numbers (any format)
- EIN: Employer Identification Numbers
- PHONE: Phone numbers (any format)
- EMAIL: Email addresses
- ADDRESS: Physical addresses, street addresses
- DOB: Dates of birth
- MEDICAL: Medical record numbers, diagnoses, medications, procedures
- FINANCIAL: Bank account numbers, credit card numbers, routing numbers
- ID_NUMBER: Driver's license, passport, policy numbers, member IDs
- IP_ADDRESS: IP addresses
- BIOMETRIC: Biometric identifiers

For each PII found, replace it with [REDACTED_TYPE] in the redacted text.
Be aggressive — when in doubt, redact. False positives are safer than false negatives.`,
          },
          {
            role: "user",
            content: `Analyze and redact PII from this text:\n\n${text}${context ? `\n\nContext: ${context}` : ""}`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "pii_analysis",
              description: "Return PII analysis results with redacted text",
              parameters: {
                type: "object",
                properties: {
                  has_pii: {
                    type: "boolean",
                    description: "Whether any PII/PHI was detected",
                  },
                  redacted_text: {
                    type: "string",
                    description: "The text with all PII replaced by [REDACTED_TYPE] markers",
                  },
                  detected_items: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        type: {
                          type: "string",
                          enum: [
                            "PERSON_NAME", "SSN", "EIN", "PHONE", "EMAIL",
                            "ADDRESS", "DOB", "MEDICAL", "FINANCIAL",
                            "ID_NUMBER", "IP_ADDRESS", "BIOMETRIC",
                          ],
                        },
                        original: {
                          type: "string",
                          description: "The original PII text found",
                        },
                        confidence: {
                          type: "number",
                          description: "Confidence score 0-1",
                        },
                      },
                      required: ["type", "original", "confidence"],
                      additionalProperties: false,
                    },
                  },
                  risk_level: {
                    type: "string",
                    enum: ["none", "low", "medium", "high", "critical"],
                    description: "Overall risk level based on PII types found",
                  },
                },
                required: ["has_pii", "redacted_text", "detected_items", "risk_level"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "pii_analysis" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required" }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      // Fallback to regex on AI failure
      console.error("AI PII detection failed, falling back to regex:", response.status);
      const regexResult = regexRedact(text);
      return new Response(JSON.stringify({ ...regexResult, fallback: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiResult = await response.json();
    const toolCall = aiResult.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall?.function?.arguments) {
      const regexResult = regexRedact(text);
      return new Response(JSON.stringify({ ...regexResult, fallback: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const piiAnalysis = JSON.parse(toolCall.function.arguments);

    // Log audit event for PII detection
    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    if (piiAnalysis.has_pii) {
      await serviceClient.rpc("log_audit", {
        _user_id: userId,
        _action: "pii_detected",
        _resource_type: "text_content",
        _metadata: {
          risk_level: piiAnalysis.risk_level,
          detected_types: piiAnalysis.detected_items.map((i: any) => i.type),
          item_count: piiAnalysis.detected_items.length,
        },
      });
    }

    return new Response(
      JSON.stringify({
        has_pii: piiAnalysis.has_pii,
        redacted_text: piiAnalysis.redacted_text,
        detected_items: piiAnalysis.detected_items.map((item: any) => ({
          type: item.type,
          confidence: item.confidence,
          // Never return the original PII text to the client
        })),
        risk_level: piiAnalysis.risk_level,
        method: "ml",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("redact-pii error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// Regex fallback for when AI is unavailable
function regexRedact(text: string) {
  const patterns: Array<{ type: string; regex: RegExp }> = [
    { type: "SSN", regex: /\b\d{3}[-\s]?\d{2}[-\s]?\d{4}\b/g },
    { type: "EIN", regex: /\b\d{2}[-\s]?\d{7}\b/g },
    { type: "PHONE", regex: /\b(?:\+?1[-\s.]?)?\(?\d{3}\)?[-\s.]?\d{3}[-\s.]?\d{4}\b/g },
    { type: "EMAIL", regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g },
    { type: "IP_ADDRESS", regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g },
    { type: "FINANCIAL", regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g },
  ];

  let redacted = text;
  const detected: Array<{ type: string; confidence: number }> = [];

  for (const { type, regex } of patterns) {
    const matches = text.match(regex);
    if (matches) {
      for (const match of matches) {
        redacted = redacted.replace(match, `[REDACTED_${type}]`);
        detected.push({ type, confidence: 0.9 });
      }
    }
  }

  return {
    has_pii: detected.length > 0,
    redacted_text: redacted,
    detected_items: detected,
    risk_level: detected.length === 0 ? "none" : detected.some((d) => ["SSN", "FINANCIAL", "MEDICAL"].includes(d.type)) ? "critical" : "medium",
    method: "regex",
  };
}
