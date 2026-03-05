import { supabase } from "@/integrations/supabase/client";
import type { SessionLog, DailyReport } from "@/types/glassai";

export async function fetchSessions(limit = 50): Promise<SessionLog[]> {
  const { data, error } = await supabase
    .from("coaching_sessions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data || []) as unknown as SessionLog[];
}

export async function fetchReports(limit = 30): Promise<DailyReport[]> {
  const { data, error } = await supabase
    .from("daily_reports")
    .select("*")
    .order("report_date", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data || []) as unknown as DailyReport[];
}

export async function generateDailyReport(date: string = new Date().toISOString().split("T")[0]): Promise<DailyReport> {
  // Fetch today's sessions
  const today = date || new Date().toISOString().split("T")[0];
  const { data: sessions } = await supabase
    .from("coaching_sessions")
    .select("*")
    .gte("created_at", `${today}T00:00:00`)
    .lte("created_at", `${today}T23:59:59`);

  const { data, error } = await supabase.functions.invoke("daily-report", {
    body: { date: today, sessions: sessions || [] },
  });

  if (error) throw new Error(error.message || "Failed to generate report");

  return data;
}

// --- Contextual Search (Perplexity) ---

export interface ContextualSearchOptions {
  model?: "sonar" | "sonar-pro" | "sonar-reasoning";
  recency?: "day" | "week" | "month" | "year";
  domains?: string[];
  temperature?: number;
}

export interface ContextualSearchResult {
  success: boolean;
  answer?: string;
  citations?: string[];
  model?: string;
  error?: string;
}

export async function contextualSearch(
  query: string,
  context?: { url?: string; pageTitle?: string; goal?: string },
  options?: ContextualSearchOptions
): Promise<ContextualSearchResult> {
  const { data, error } = await supabase.functions.invoke("contextual-search", {
    body: { query, context, options },
  });

  if (error) return { success: false, error: error.message };
  return data;
}

// --- Page Analysis (Firecrawl) ---

export interface PageAnalysisResult {
  success: boolean;
  markdown?: string;
  links?: string[];
  metadata?: Record<string, unknown>;
  error?: string;
}

export async function analyzePage(
  url: string,
  mode: "scrape" | "map" | "search" = "scrape",
  options?: Record<string, unknown>
): Promise<PageAnalysisResult> {
  const { data, error } = await supabase.functions.invoke("analyze-page", {
    body: { url, mode, options },
  });

  if (error) return { success: false, error: error.message };
  return data;
}
