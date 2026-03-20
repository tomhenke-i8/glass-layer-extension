import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { resumeText, linkedinData, feedback, conversationHistory } = await req.json();

    if (!resumeText) {
      return new Response(JSON.stringify({ error: "Resume text is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const systemPrompt = `You are a professional resume writer and career coach. Your job is to update and improve resumes by merging information from multiple sources.

RULES:
- Preserve the person's authentic voice and experience
- Never fabricate experience, skills, or accomplishments
- Use strong action verbs and quantify achievements where possible
- Keep formatting clean and ATS-friendly
- If LinkedIn data is provided, incorporate any newer roles, skills, or accomplishments not in the resume
- If user feedback is provided, apply those specific changes
- Output the updated resume in clean markdown format
- Include a "Changes Made" section at the end summarizing what was updated and why`;

    const messages: Array<{ role: string; content: string }> = [
      { role: "system", content: systemPrompt },
    ];

    // Build the user prompt
    let userPrompt = `Here is my current resume:\n\n---\n${resumeText}\n---\n\n`;

    if (linkedinData) {
      userPrompt += `Here is data from my LinkedIn profile:\n\n---\n${linkedinData}\n---\n\n`;
    }

    if (conversationHistory && conversationHistory.length > 0) {
      // Add conversation history for iterative refinement
      for (const msg of conversationHistory) {
        messages.push({ role: msg.role, content: msg.content });
      }
    }

    if (feedback) {
      userPrompt += `Additional instructions from me:\n${feedback}\n\n`;
    }

    if (!conversationHistory || conversationHistory.length === 0) {
      userPrompt += `Please analyze my resume and LinkedIn data, then produce an updated resume draft. Highlight what changed and why.`;
    } else {
      userPrompt = feedback || "Please continue refining based on our conversation.";
    }

    messages.push({ role: "user", content: userPrompt });

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited — please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI processing failed");
    }

    const result = await response.json();
    const content = result.choices?.[0]?.message?.content || "";

    return new Response(JSON.stringify({ updatedResume: content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("career-update-resume error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
