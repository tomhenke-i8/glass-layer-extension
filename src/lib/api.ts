import { supabase } from "@/integrations/supabase/client";
import type { SessionLog, DailyReport } from "@/types/glassai";

export async function fetchSessions(limit = 50, domain?: string): Promise<SessionLog[]> {
  let query = supabase
    .from("coaching_sessions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (domain) {
    query = query.ilike("url", `%${domain}%`);
  }

  const { data, error } = await query;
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
  const today = date || new Date().toISOString().split("T")[0];

  // Fetch coaching sessions for the day
  const { data: sessions } = await supabase
    .from("coaching_sessions")
    .select("*")
    .gte("created_at", `${today}T00:00:00`)
    .lte("created_at", `${today}T23:59:59`);

  // Also fetch scribe observations (browsing activity from extension)
  const { data: scribeEvents } = await supabase
    .from("shared_memory")
    .select("*")
    .eq("source_product", "glassai-scribe")
    .gte("created_at", `${today}T00:00:00`)
    .lte("created_at", `${today}T23:59:59`)
    .order("created_at", { ascending: false })
    .limit(200);

  const { data, error } = await supabase.functions.invoke("daily-report", {
    body: {
      date: today,
      sessions: sessions || [],
      scribe_events: scribeEvents || [],
    },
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

// --- Text-to-Speech (ElevenLabs) ---

export interface TextToSpeechOptions {
  voiceId?: string;
  modelId?: string;
  outputFormat?: string;
}

/**
 * Convert text to speech audio via ElevenLabs.
 * Returns an audio Blob that can be played with `new Audio(URL.createObjectURL(blob))`.
 */
export async function textToSpeech(
  text: string,
  options?: TextToSpeechOptions
): Promise<{ success: boolean; audio?: Blob; error?: string }> {
  try {
    const response = await supabase.functions.invoke("text-to-speech", {
      body: { text, ...options },
    });

    // supabase.functions.invoke returns { data, error }
    // For binary responses, data is a Blob
    if (response.error) {
      return { success: false, error: response.error.message };
    }

    // The response data should be a Blob (audio binary)
    if (response.data instanceof Blob) {
      return { success: true, audio: response.data };
    }

    // If it came back as JSON, it's likely an error
    if (response.data?.error) {
      return { success: false, error: response.data.error };
    }

    return { success: false, error: "Unexpected response format" };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

// --- Forward-to-Glass Email Ingestion ---

export async function ingestEmail(params: {
  subject?: string;
  body: string;
  sender?: string;
  forwarded_from?: string;
  user_id: string;
}): Promise<{ success: boolean; entities_extracted?: number; types?: string[]; error?: string }> {
  const { data, error } = await supabase.functions.invoke("ingest-email", {
    body: params,
  });
  if (error) return { success: false, error: error.message };
  return data;
}

// --- Calendar Context / Meeting Prep ---

export async function processCalendarEvents(params: {
  user_id: string;
  events: Array<{
    title: string;
    start: string;
    end?: string;
    attendees?: string[];
    description?: string;
    location?: string;
  }>;
}): Promise<{ success: boolean; meetings_processed?: number; prep?: any[]; error?: string }> {
  const { data, error } = await supabase.functions.invoke("calendar-context", {
    body: params,
  });
  if (error) return { success: false, error: error.message };
  return data;
}

// --- Local File Indexing ---

export async function indexLocalFiles(params: {
  user_id: string;
  files: Array<{
    name: string;
    path: string;
    extension: string;
    content: string;
    size_bytes?: number;
  }>;
}): Promise<{ success: boolean; files_indexed?: number; categories?: string[]; error?: string }> {
  const { data, error } = await supabase.functions.invoke("index-files", {
    body: params,
  });
  if (error) return { success: false, error: error.message };
  return data;
}
