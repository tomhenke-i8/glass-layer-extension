import { supabase } from "@/integrations/supabase/client";
import type { SessionLog, DailyReport } from "@/types/unicoach";

const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;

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

  const resp = await fetch(`${FUNCTIONS_URL}/daily-report`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ date: today, sessions: sessions || [] }),
  });

  if (!resp.ok) {
    const err = await resp.json();
    throw new Error(err.error || "Failed to generate report");
  }

  return resp.json();
}
