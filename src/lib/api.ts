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
