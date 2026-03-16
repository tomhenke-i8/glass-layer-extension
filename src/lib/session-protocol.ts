import { supabase } from "@/integrations/supabase/client";

export interface SessionProtocolPayload {
  session_title: string;
  summary: string;
  topics: string[];
  decisions_made: Array<{ decision: string; rationale?: string }>;
  files_changed: string[];
  requests_log: Array<{ request: string; status: string }>;
  raw_transcript: string;
  pending_tasks: Array<{ task: string; status: string; priority?: string }>;
  features_documented: Array<{ feature: string; status: string; description?: string }>;
  changes_made: Array<{ change: string; files?: string[]; type?: string }>;
  next_session_context: string;
  metadata?: Record<string, unknown>;
}

export interface ProtocolResult {
  success: boolean;
  archive?: unknown;
  protocol_results?: {
    sentiment_signals_found: number;
    feature_requests_filed: string[];
    pending_tasks_count: number;
    features_documented_count: number;
    changes_documented_count: number;
  };
  error?: string;
}

export interface UnsavedCheck {
  success: boolean;
  has_recent_archive: boolean;
  last_archive: unknown;
  pending_tasks: Array<{ task: string; status: string }>;
  next_session_context: string | null;
  reminder: string | null;
}

/**
 * Run the full session end protocol.
 * Triggered by saying "run protocol" in chat.
 */
export async function runSessionProtocol(payload: SessionProtocolPayload): Promise<ProtocolResult> {
  const { data, error } = await supabase.functions.invoke("session-archive", {
    body: { action: "run_protocol", ...payload },
  });

  if (error) {
    console.error("Session protocol error:", error);
    return { success: false, error: error.message };
  }

  return data as ProtocolResult;
}

/**
 * Check if the previous session was properly archived.
 * Call at the start of each new session.
 */
export async function checkUnsavedSession(): Promise<UnsavedCheck | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // First, auto-archive any missed sessions
  try {
    await supabase.functions.invoke("session-archive", {
      body: { action: "auto_session_start" },
    });
  } catch (e) {
    console.warn("Auto session start failed (non-critical):", e);
  }

  const { data, error } = await supabase.functions.invoke("session-archive", {
    body: { action: "check_unsaved" },
  });

  if (error) {
    console.error("Unsaved check error:", error);
    return null;
  }

  return data as UnsavedCheck;
}

/**
 * Session protocol trigger phrases the chat should detect.
 */
export const PROTOCOL_TRIGGERS = [
  "run protocol",
  "end session",
  "save session",
  "archive session",
  "session end",
];

export function isProtocolTrigger(message: string): boolean {
  const lower = message.toLowerCase().trim();
  return PROTOCOL_TRIGGERS.some(trigger => lower.includes(trigger));
}
