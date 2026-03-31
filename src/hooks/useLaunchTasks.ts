import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface LaunchTask {
  id: string;
  title: string;
  category: string;
  priority: string;
  is_done: boolean;
  done_at: string | null;
  notes: string | null;
  source: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export function useLaunchTasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<LaunchTask[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("launch_tasks" as any)
      .select("*")
      .eq("user_id", user.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    setTasks((data as any as LaunchTask[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const addTask = async (title: string, category = "general", priority = "medium", notes?: string) => {
    if (!user) return;
    const maxOrder = tasks.length > 0 ? Math.max(...tasks.map(t => t.sort_order)) + 1 : 0;
    await supabase.from("launch_tasks" as any).insert({
      user_id: user.id,
      title,
      category,
      priority,
      notes: notes || null,
      sort_order: maxOrder,
      source: "manual",
    } as any);
    await fetchTasks();
  };

  const toggleTask = async (id: string, currentDone: boolean) => {
    await supabase
      .from("launch_tasks" as any)
      .update({
        is_done: !currentDone,
        done_at: !currentDone ? new Date().toISOString() : null,
      } as any)
      .eq("id", id);
    setTasks(prev =>
      prev.map(t => t.id === id ? { ...t, is_done: !currentDone, done_at: !currentDone ? new Date().toISOString() : null } : t)
    );
  };

  const updateTask = async (id: string, updates: Partial<Pick<LaunchTask, "title" | "category" | "priority" | "notes">>) => {
    await supabase.from("launch_tasks" as any).update(updates as any).eq("id", id);
    await fetchTasks();
  };

  const deleteTask = async (id: string) => {
    await supabase.from("launch_tasks" as any).delete().eq("id", id);
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const seedDefaultTasks = async () => {
    if (!user || tasks.length > 0) return;
    const defaults = getDefaultTasks();
    const inserts = defaults.map((t, i) => ({
      user_id: user.id,
      title: t.title,
      category: t.category,
      priority: t.priority,
      is_done: t.done,
      done_at: t.done ? new Date().toISOString() : null,
      notes: t.notes || null,
      sort_order: i,
      source: "seed",
    }));
    await supabase.from("launch_tasks" as any).insert(inserts as any);
    await fetchTasks();
  };

  const doneCount = tasks.filter(t => t.is_done).length;
  const totalCount = tasks.length;
  const progress = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return { tasks, loading, addTask, toggleTask, updateTask, deleteTask, seedDefaultTasks, doneCount, totalCount, progress, refetch: fetchTasks };
}

function getDefaultTasks() {
  return [
    // Critical - Immediate
    { title: "Fix all links to use relative paths (not glassai.dev)", category: "website", priority: "critical", done: true },
    { title: "Proper OG image (1200×630 branded)", category: "website", priority: "critical", done: false },
    { title: "Provisional patent filed (Patent Pending)", category: "legal", priority: "critical", done: false },
    { title: "Patent draft sent to attorney", category: "legal", priority: "critical", done: false },
    
    // High Priority - This Week
    { title: "Deploy VTB email endpoints (provision-domain, mailbox, warmup, status)", category: "email", priority: "high", done: false },
    { title: "Email infrastructure tested end-to-end", category: "email", priority: "high", done: false },
    { title: "Record 'Just Tell It' 60-sec demo video (5 diverse tasks)", category: "marketing", priority: "high", done: false },
    { title: "50 influencer targets scored & reports ready", category: "marketing", priority: "high", done: false },
    { title: "Influencer audit reports generated (50)", category: "marketing", priority: "high", done: false },
    { title: "Onboarding flow user-tested", category: "product", priority: "high", done: false },
    { title: "OG meta tags / social previews verified", category: "website", priority: "high", done: false },
    { title: "Desktop app (Tauri) signed & notarized", category: "product", priority: "high", done: false },
    { title: "Demo video on landing page", category: "website", priority: "high", done: false },
    
    // Medium Priority - Pre-Launch
    { title: "Update landing page with point-solution fatigue copy", category: "marketing", priority: "medium", done: false },
    { title: "Update pricing page with savings calculator", category: "marketing", priority: "medium", done: false },
    { title: "Add 'Stack Killer' badge for early adopters", category: "product", priority: "medium", done: false },
    { title: "Seed marketplace with 5-10 niche categories", category: "product", priority: "medium", done: false },
    { title: "Creator Earnings page + Publish as Mini-Business flow", category: "product", priority: "medium", done: false },
    { title: "Website audit → Fixed Preview generalized to any URL", category: "product", priority: "medium", done: false },
    { title: "Record 'cancel my stack in 60 seconds' demo", category: "marketing", priority: "medium", done: false },
    { title: "Beta user survey with 'tools cancelled' question", category: "marketing", priority: "medium", done: false },
    
    // Completed
    { title: "Product brief finalized", category: "docs", priority: "medium", done: true },
    { title: "Prior art search completed", category: "legal", priority: "medium", done: true },
    { title: "Chrome Extension store listing submitted", category: "product", priority: "medium", done: true, notes: "In review — check Chrome Developer Dashboard" },
    { title: "Landing page live", category: "website", priority: "medium", done: true },
    { title: "Pricing strategy & tiers documented", category: "docs", priority: "medium", done: true },
    { title: "AI cost audit completed", category: "docs", priority: "medium", done: true },
    { title: "Virality marketing plan documented", category: "docs", priority: "medium", done: true },
    { title: "Financial pro forma completed", category: "docs", priority: "medium", done: true },
    { title: "Marketplace seeded with 3+ templates", category: "product", priority: "medium", done: true },
    { title: "Workflow presets configured", category: "product", priority: "medium", done: true },
    { title: "Creator Audit agent task (scalable per-creator reports)", category: "product", priority: "medium", done: true, notes: "creator-audit edge fn → Firecrawl + Gemini Flash → micro-site" },
    { title: "Stripe billing plans activated", category: "billing", priority: "medium", done: true, notes: "Starter $29, Pro $59, Turnkey $99 — live in Stripe" },
    { title: "Privacy policy & ToS pages live", category: "legal", priority: "medium", done: true },
    { title: "Patent Pending notice on website", category: "legal", priority: "medium", done: true },
    { title: "Product specs page published", category: "product", priority: "medium", done: true },
    { title: "Support chat-to-ticket system live", category: "product", priority: "medium", done: true },
    { title: "Influencer outreach templates finalized", category: "marketing", priority: "medium", done: true },
    { title: "Co-Creation → real AI generation wired", category: "product", priority: "medium", done: true },
    { title: "Shareable micro-site viral loop (/s/:slug)", category: "product", priority: "medium", done: true },
    { title: "Capability cascade mid-flow reveals", category: "product", priority: "medium", done: true },
    { title: "Query tracker for marketplace taskisizing", category: "product", priority: "medium", done: true },
    { title: "Deal room / investor overview document", category: "docs", priority: "medium", done: true, notes: "Consolidated from Grok strategic analysis" },
    { title: "Strategic analysis & financial forecast", category: "docs", priority: "medium", done: true },
  ];
}
