import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Tracks chat queries in popular_queries table for "taskisizing" —
 * turning common questions into marketplace task templates.
 */
export function useQueryTracker() {
  const trackQuery = useCallback(async (rawQuery: string) => {
    if (!rawQuery || rawQuery.length < 10) return;

    // Normalize: lowercase, trim, collapse whitespace
    const normalized = rawQuery.toLowerCase().trim().replace(/\s+/g, " ").replace(/[?!.]+$/, "");

    try {
      // Try to increment existing
      const { data: existing } = await supabase
        .from("popular_queries")
        .select("id, query_count")
        .eq("normalized_query", normalized)
        .maybeSingle();

      if (existing) {
        await supabase
          .from("popular_queries")
          .update({
            query_count: (existing.query_count ?? 1) + 1,
            last_asked_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id);
      } else {
        // Categorize with simple keyword matching
        const category = categorizeQuery(normalized);
        await supabase.from("popular_queries").insert({
          query_text: rawQuery.trim(),
          normalized_query: normalized,
          category,
        });
      }
    } catch {
      // Silent fail — tracking shouldn't break the app
    }
  }, []);

  return { trackQuery };
}

function categorizeQuery(q: string): string {
  const map: [string[], string][] = [
    [["cancel", "unsubscribe", "stop", "end"], "Account Management"],
    [["password", "login", "sign in", "reset", "2fa", "mfa"], "Security"],
    [["email", "send", "reply", "draft", "inbox"], "Email"],
    [["plan", "trip", "travel", "flight", "hotel", "vacation"], "Travel"],
    [["budget", "finance", "money", "tax", "invest", "save"], "Finance"],
    [["party", "birthday", "event", "invite", "rsvp"], "Events"],
    [["health", "doctor", "appointment", "fitness", "diet"], "Health"],
    [["resume", "job", "career", "linkedin", "interview"], "Career"],
    [["school", "homework", "study", "learn", "course"], "Education"],
    [["recipe", "cook", "meal", "grocery", "dinner"], "Home & Family"],
    [["website", "social", "post", "content", "marketing"], "Marketing"],
    [["legal", "contract", "agreement", "terms"], "Legal"],
  ];

  for (const [keywords, cat] of map) {
    if (keywords.some((kw) => q.includes(kw))) return cat;
  }
  return "General";
}
