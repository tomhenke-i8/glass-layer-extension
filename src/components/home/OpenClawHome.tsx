import { useState } from "react";
import { motion } from "framer-motion";
import {
  Terminal, Activity, Cpu, Zap, ChevronRight, Clock,
  Shield, AlertTriangle, Server, Code2, Play, Eye,
  Cog, Database, Globe, Lock, Paintbrush, RefreshCw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useGlobalChat } from "@/contexts/GlobalChatContext";

function useSystemStatus() {
  const { user } = useAuth();
  // Cache system status for 5 minutes — manual refresh still available
  // Reduce to staleTime: 0 when live traffic requires real-time freshness
  const freshOpts = { staleTime: 5 * 60_000, refetchOnMount: true as const };

  const { data: latestRun, dataUpdatedAt, refetch: r1 } = useQuery({
    queryKey: ["oc-latest-run", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("agent_runs")
        .select("id, status, updated_at")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
    enabled: !!user,
    ...freshOpts,
  });

  const { data: templateCount, refetch: r2 } = useQuery({
    queryKey: ["oc-skills"],
    queryFn: async () => {
      const { count } = await supabase
        .from("task_templates")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true);
      return count || 0;
    },
    ...freshOpts,
  });

  const { data: memoryCount, refetch: r3 } = useQuery({
    queryKey: ["oc-memory", user?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from("behavioral_memory")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user!.id);
      return count || 0;
    },
    enabled: !!user,
    ...freshOpts,
  });

  const { data: recentRuns, refetch: r4 } = useQuery({
    queryKey: ["oc-recent-runs", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("agent_runs")
        .select("id, goal, status, updated_at")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false })
        .limit(5);
      return data || [];
    },
    enabled: !!user,
    ...freshOpts,
  });

  const agentStatus = latestRun
    ? latestRun.status === "running" ? "RUNNING" : "IDLE"
    : "IDLE";

  const heartbeat = latestRun
    ? formatTimeAgo(latestRun.updated_at)
    : "—";

  const refetchAll = () => { r1(); r2(); r3(); r4(); };

  return {
    status: [
      { label: "AGENT STATUS", value: agentStatus, ok: agentStatus !== "IDLE" || !!latestRun },
      { label: "SKILLS LOADED", value: String(templateCount || 0), ok: (templateCount || 0) > 0 },
      { label: "HEARTBEAT", value: heartbeat, ok: !!latestRun },
      { label: "MEMORY", value: `${memoryCount || 0} entries`, ok: (memoryCount || 0) > 0 },
    ],
    recentRuns: recentRuns && recentRuns.length > 0
      ? recentRuns.map(r => ({
          status: r.status === "completed" ? "✓ Completed" : r.status === "running" ? "⟳ Running" : r.status === "failed" ? "✗ Failed" : r.status,
          time: formatTimeAgo(r.updated_at),
          goal: r.goal,
        }))
      : [{ status: "No agent runs yet", time: "—", goal: "Run your first agent task to see history here" }],
    lastUpdatedAt: dataUpdatedAt || Date.now(),
    refetchAll,
  };
}

function formatTimeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function OpenClawHome({ displayName }: { displayName?: string }) {
  const navigate = useNavigate();
  const { openChat: globalOpenChat } = useGlobalChat();
  const [cmdInput, setCmdInput] = useState("");
  const [modernTheme, setModernTheme] = useState(() => 
    localStorage.getItem("oc-modern-theme") === "true"
  );
  const { status: SYSTEM_STATUS, recentRuns: RECENT_RUNS, lastUpdatedAt, refetchAll } = useSystemStatus();

  const toggleTheme = () => {
    const next = !modernTheme;
    setModernTheme(next);
    localStorage.setItem("oc-modern-theme", next ? "true" : "false");
  };

  const handleCmd = (e: React.FormEvent) => {
    e.preventDefault();
    if (cmdInput.trim()) {
      globalOpenChat(cmdInput.trim(), true);
      setCmdInput("");
    }
  };

  // Modern theme class overrides
  const cx = modernTheme ? {
    bg: "bg-background min-h-screen -mt-4 pt-4",
    card: "border border-border/50 rounded-2xl bg-card/60 backdrop-blur-sm",
    surface: "border border-border/50 bg-card/40 backdrop-blur-sm rounded-xl",
    heading: "text-primary",
    muted: "text-muted-foreground",
    accent: "text-primary",
    accentDim: "text-muted-foreground",
    input: "bg-card/60 backdrop-blur-sm",
    teal: "text-primary",
    glow: "",
    font: "font-sans",
    statusBg: "border border-border/50 bg-card/40 backdrop-blur-sm p-3 rounded-xl",
  } : {
    bg: "bg-oc-radial min-h-screen -mt-4 pt-4",
    card: "border border-oc-border rounded-lg bg-oc-bg/80 oc-glow-coral",
    surface: "border border-oc-border bg-oc-surface/40 rounded-md",
    heading: "text-oc-coral",
    muted: "text-oc-muted",
    accent: "text-oc-coral",
    accentDim: "text-oc-coral-dim",
    input: "bg-oc-bg/90",
    teal: "text-oc-teal",
    glow: "oc-glow-coral",
    font: "font-mono",
    statusBg: "border border-oc-border bg-oc-surface/60 p-3 rounded-md",
  };

  return (
    <div className={`space-y-6 animate-slide-up max-w-5xl mx-auto ${cx.bg}`}>
      {/* ── Header ── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className={`p-5 ${cx.card}`}
      >
        <div className="flex items-center gap-3 mb-3">
          {modernTheme ? (
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Terminal className="w-4 h-4 text-primary-foreground" />
            </div>
          ) : (
            <span className="text-2xl">🦞</span>
          )}
          <span className={`font-bold text-lg tracking-tight ${modernTheme ? "text-foreground" : "text-gradient-oc"}`} 
            style={modernTheme ? {} : { fontFamily: "'Space Grotesk', system-ui" }}>
            {modernTheme ? "Glass AI — Developer Mode" : "OpenClaw"}
          </span>
          
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className={`ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              modernTheme 
                ? "bg-primary/10 text-primary hover:bg-primary/20"
                : "bg-oc-teal/10 text-oc-teal hover:bg-oc-teal/20"
            }`}
          >
            <Paintbrush className="w-3 h-3" />
            {modernTheme ? "Classic" : "Modern"}
          </button>
        </div>
        <p className={`font-bold text-sm uppercase tracking-wider mb-2 ${cx.heading}`}>
          {modernTheme ? "Full power. Clean interface." : "The AI that actually does things."}
        </p>
        <p className={`text-sm leading-relaxed ${cx.muted}`}>
          {modernTheme 
            ? "Same OpenClaw engine with glassmorphism UI. Per-action consent, audit logging, and PII redaction all active."
            : "You're looking at the raw engine. Same power as the terminal — per-action consent, audit logging, and PII redaction still active. Glass wraps OpenClaw, it doesn't water it down."
          }
        </p>
      </motion.div>

      {/* ── System Status ── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <div className="flex items-center justify-end gap-2 mb-1">
          <span className={`text-[10px] ${cx.muted}`}>
            Updated {formatTimeAgo(new Date(lastUpdatedAt).toISOString())}
          </span>
          <button
            onClick={refetchAll}
            className={`p-0.5 rounded transition-colors ${cx.muted} hover:${cx.teal}`}
            title="Refresh stats"
          >
            <RefreshCw className="h-3 w-3" />
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {SYSTEM_STATUS.map((s) => (
          <div key={s.label} className={cx.statusBg}>
            <span className={`text-[10px] uppercase tracking-widest block mb-1 ${cx.font} ${cx.muted}`}>{s.label}</span>
            <span className={`text-sm font-bold ${cx.font} ${s.ok ? cx.teal : cx.accentDim}`}>{s.value}</span>
          </div>
        ))}
        </div>
      </motion.div>

      {/* ── Quick Start terminal ── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className={modernTheme 
          ? "border border-border/50 rounded-2xl overflow-hidden bg-card/60 backdrop-blur-sm"
          : "border border-oc-border rounded-lg overflow-hidden"
        }
      >
        <div className={`flex items-center gap-2 px-4 py-2.5 border-b ${
          modernTheme ? "bg-secondary/50 border-border/50" : "bg-oc-surface/80 border-oc-border"
        }`}>
          <div className="flex gap-1.5">
            <div className={`w-2.5 h-2.5 rounded-full ${modernTheme ? "bg-destructive/60" : "bg-oc-coral"}`} />
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: "hsl(45 80% 55%)" }} />
            <div className={`w-2.5 h-2.5 rounded-full ${modernTheme ? "bg-primary" : "bg-oc-teal"}`} />
          </div>
          <span className={`text-[10px] uppercase tracking-widest ml-2 ${cx.font} ${cx.muted}`}>Agent Terminal</span>
        </div>
        <form onSubmit={handleCmd} className={`p-4 ${cx.input}`}>
          {!modernTheme && (
            <div className="text-xs text-oc-muted font-mono mb-3">
              <span className="text-oc-muted/60"># Works everywhere. Installs everything. You're welcome. 🦞</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <span className={`text-sm font-bold ${cx.font} ${cx.teal}`}>❯</span>
            <input
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              placeholder="Define goal for agent execution..."
              className={`flex-1 bg-transparent text-sm text-foreground outline-none ${cx.font} placeholder:${cx.muted}/50`}
            />
            <Button 
              type="submit" 
              size="sm" 
              variant={modernTheme ? "default" : "ghost"}
              className={modernTheme 
                ? "h-7 px-3 rounded-lg text-xs"
                : "text-oc-coral hover:text-oc-coral hover:bg-oc-coral/10 h-7 px-3 rounded-md font-mono text-xs"
              }
            >
              <Play className="h-3 w-3 mr-1" /> RUN
            </Button>
          </div>
        </form>
      </motion.div>

      {/* ── Two-column: Agent Runs + Config ── */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Left: Recent Runs */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-3 space-y-3"
        >
          <div className="flex items-center gap-2">
            {!modernTheme && <span className="text-oc-coral font-bold">❯</span>}
            <h2 className={`text-xs uppercase tracking-widest font-bold ${cx.heading}`}>Agent Run Log</h2>
          </div>
          <div className={`divide-y ${modernTheme ? "divide-border/30" : "divide-oc-border"} ${cx.surface}`}>
            {RECENT_RUNS.map((run, i) => (
              <div key={i} className="p-3 flex items-start gap-3">
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                  run.status.includes("✓") ? (modernTheme ? "bg-primary" : "bg-oc-teal") :
                  run.status.includes("⟳") ? "bg-warning" :
                  run.status.includes("✗") ? "bg-destructive" :
                  (modernTheme ? "bg-muted-foreground" : "bg-oc-coral-dim")
                }`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium ${cx.font} text-foreground/80`}>{run.status}</p>
                  <p className={`text-[11px] mt-0.5 ${cx.muted} truncate`}>{run.goal}</p>
                </div>
                <span className={`text-[10px] shrink-0 ${cx.font} ${cx.muted}`}>{run.time}</span>
              </div>
            ))}
          </div>
          <Button
            variant={modernTheme ? "outline" : "ghost"}
            size="sm"
            className={modernTheme 
              ? "text-xs gap-1.5 w-full justify-center rounded-xl"
              : "text-oc-teal hover:text-oc-teal hover:bg-oc-teal/10 rounded-md text-xs gap-1.5 w-full justify-center font-mono"
            }
            onClick={() => navigate("/agent")}
          >
            <Zap className="h-3 w-3" /> Launch New Agent Run
          </Button>
        </motion.div>

        {/* Right: System Config */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="lg:col-span-2 space-y-3"
        >
          <div className="flex items-center gap-2">
            {!modernTheme && <span className="text-oc-coral font-bold">❯</span>}
            <h2 className={`text-xs uppercase tracking-widest font-bold ${cx.heading}`}>System Config</h2>
          </div>
          <div className={`p-3 space-y-3 text-xs ${cx.font} ${cx.surface}`}>
            {[
              { key: "execution_mode", val: "local", icon: Server },
              { key: "consent_gate", val: "per-action", icon: Shield },
              { key: "safety_layer", val: "glass-guardrails", icon: Lock },
              { key: "audit_logging", val: "enabled", icon: Code2 },
              { key: "pii_redaction", val: "active", icon: Eye },
            ].map(cfg => (
              <div key={cfg.key} className="flex items-center gap-2">
                <cfg.icon className={`h-3 w-3 shrink-0 ${cx.accentDim}`} />
                <span className={cx.muted}>{cfg.key}:</span>
                <span className={`ml-auto ${cx.teal}`}>{cfg.val}</span>
              </div>
            ))}
          </div>

          <div className={`p-3 space-y-2 ${cx.surface}`}>
            <h3 className={`text-[10px] uppercase tracking-widest ${cx.font} ${cx.muted}`}>Quick Access</h3>
            {[
              { label: "Agent Runs", to: "/agent", icon: Zap },
              { label: "Scheduler", to: "/scheduling", icon: Clock },
              { label: "Entity Graph", to: "/contacts", icon: Database },
              { label: "Config", to: "/settings", icon: Cog },
            ].map(link => (
              <button
                key={link.label}
                onClick={() => navigate(link.to)}
                className={`w-full flex items-center gap-2 p-2 text-xs transition-colors ${cx.font} ${
                  modernTheme 
                    ? "text-muted-foreground hover:text-primary hover:bg-primary/5 rounded-lg"
                    : "text-oc-muted hover:text-oc-teal hover:bg-oc-teal/5 rounded-md"
                }`}
              >
                <link.icon className="h-3 w-3" />
                <span className="flex-1 text-left">{link.label}</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            ))}
          </div>

          {/* Safety disclaimer */}
          <div className={modernTheme 
            ? "border border-primary/20 bg-primary/5 rounded-xl p-3"
            : "border border-oc-teal/20 bg-oc-teal/5 rounded-md p-3"
          }>
            <p className={`text-[10px] leading-relaxed ${cx.font} ${modernTheme ? "text-primary/80" : "text-oc-teal/80"}`}>
              🛡️ Glass safety layer active. All actions require your explicit consent. 
              Switch to Personal or Professional mode in Settings for a guided experience.
            </p>
          </div>
        </motion.div>
      </div>

    </div>
  );
}
