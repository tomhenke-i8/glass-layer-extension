import { useState } from "react";
import { motion } from "framer-motion";
import {
  Terminal, Activity, Cpu, Zap, ChevronRight, Clock,
  Shield, AlertTriangle, Server, Code2, Play, Eye,
  Cog, Database, Globe, Lock, Paintbrush
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import InlineChatSheet from "@/components/InlineChatSheet";

const SYSTEM_STATUS = [
  { label: "AGENT STATUS", value: "IDLE", ok: true },
  { label: "SKILLS LOADED", value: "0", ok: false },
  { label: "HEARTBEAT", value: "—", ok: false },
  { label: "MEMORY", value: "0 entries", ok: false },
];

const RECENT_RUNS = [
  { status: "No agent runs yet", time: "—", goal: "Run your first agent task to see history here" },
];

export default function OpenClawHome({ displayName }: { displayName?: string }) {
  const navigate = useNavigate();
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInitialQuery, setChatInitialQuery] = useState("");
  const [cmdInput, setCmdInput] = useState("");
  const [modernTheme, setModernTheme] = useState(() => 
    localStorage.getItem("oc-modern-theme") === "true"
  );

  const toggleTheme = () => {
    const next = !modernTheme;
    setModernTheme(next);
    localStorage.setItem("oc-modern-theme", next ? "true" : "false");
  };

  const handleCmd = (e: React.FormEvent) => {
    e.preventDefault();
    if (cmdInput.trim()) {
      setChatInitialQuery(cmdInput.trim());
      setChatOpen(true);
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

      {/* ── System Status — terminal-style readout ── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-2"
      >
        {SYSTEM_STATUS.map((s) => (
          <div key={s.label} className="border border-oc-border bg-oc-surface/60 p-3 rounded-md">
            <span className="text-[10px] text-oc-muted uppercase tracking-widest block mb-1 font-mono">{s.label}</span>
            <span className={`text-sm font-bold font-mono ${s.ok ? "text-oc-teal" : "text-oc-coral-dim"}`}>{s.value}</span>
          </div>
        ))}
      </motion.div>

      {/* ── Quick Start terminal — matches openclaw.ai code block style ── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="border border-oc-border rounded-lg overflow-hidden"
      >
        <div className="flex items-center gap-2 px-4 py-2.5 bg-oc-surface/80 border-b border-oc-border">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-oc-coral" />
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: "hsl(45 80% 55%)" }} />
            <div className="w-2.5 h-2.5 rounded-full bg-oc-teal" />
          </div>
          <span className="text-[10px] text-oc-muted uppercase tracking-widest font-mono ml-2">Agent Terminal</span>
        </div>
        <form onSubmit={handleCmd} className="bg-oc-bg/90 p-4">
          <div className="text-xs text-oc-muted font-mono mb-3">
            <span className="text-oc-muted/60"># Works everywhere. Installs everything. You're welcome. 🦞</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-oc-teal font-mono text-sm font-bold">❯</span>
            <input
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              placeholder="Define goal for agent execution..."
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-oc-muted/50 outline-none font-mono"
            />
            <Button 
              type="submit" 
              size="sm" 
              variant="ghost" 
              className="text-oc-coral hover:text-oc-coral hover:bg-oc-coral/10 h-7 px-3 rounded-md font-mono text-xs"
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
            <span className="text-oc-coral font-bold">❯</span>
            <h2 className="text-xs text-oc-coral uppercase tracking-widest font-bold">Agent Run Log</h2>
          </div>
          <div className="border border-oc-border bg-oc-surface/40 rounded-md divide-y divide-oc-border">
            {RECENT_RUNS.map((run, i) => (
              <div key={i} className="p-3 flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-oc-coral-dim mt-1.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-foreground/80 font-medium font-mono">{run.status}</p>
                  <p className="text-[11px] text-oc-muted mt-0.5">{run.goal}</p>
                </div>
                <span className="text-[10px] text-oc-muted/60 shrink-0 font-mono">{run.time}</span>
              </div>
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-oc-teal hover:text-oc-teal hover:bg-oc-teal/10 rounded-md text-xs gap-1.5 w-full justify-center font-mono"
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
            <span className="text-oc-coral font-bold">❯</span>
            <h2 className="text-xs text-oc-coral uppercase tracking-widest font-bold">System Config</h2>
          </div>
          <div className="border border-oc-border bg-oc-surface/40 rounded-md p-3 space-y-3 text-xs font-mono">
            {[
              { key: "execution_mode", val: "local", icon: Server },
              { key: "consent_gate", val: "per-action", icon: Shield },
              { key: "safety_layer", val: "glass-guardrails", icon: Lock },
              { key: "audit_logging", val: "enabled", icon: Code2 },
              { key: "pii_redaction", val: "active", icon: Eye },
            ].map(cfg => (
              <div key={cfg.key} className="flex items-center gap-2">
                <cfg.icon className="h-3 w-3 text-oc-coral-dim shrink-0" />
                <span className="text-oc-muted">{cfg.key}:</span>
                <span className="text-oc-teal ml-auto">{cfg.val}</span>
              </div>
            ))}
          </div>

          <div className="border border-oc-border bg-oc-surface/40 rounded-md p-3 space-y-2">
            <h3 className="text-[10px] text-oc-muted uppercase tracking-widest font-mono">Quick Access</h3>
            {[
              { label: "Agent Runs", to: "/agent", icon: Zap },
              { label: "Scheduler", to: "/scheduling", icon: Clock },
              { label: "Entity Graph", to: "/contacts", icon: Database },
              { label: "Config", to: "/settings", icon: Cog },
            ].map(link => (
              <button
                key={link.label}
                onClick={() => navigate(link.to)}
                className="w-full flex items-center gap-2 p-2 text-xs text-oc-muted hover:text-oc-teal hover:bg-oc-teal/5 transition-colors rounded-md font-mono"
              >
                <link.icon className="h-3 w-3" />
                <span className="flex-1 text-left">{link.label}</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            ))}
          </div>

          {/* Safety disclaimer — honest about what this is */}
          <div className="border border-oc-teal/20 bg-oc-teal/5 rounded-md p-3">
            <p className="text-[10px] text-oc-teal/80 font-mono leading-relaxed">
              🛡️ Glass safety layer active. All actions require your explicit consent. 
              Switch to Consumer or Professional mode in Settings for a guided experience.
            </p>
          </div>
        </motion.div>
      </div>

      <InlineChatSheet
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        initialQuery={chatInitialQuery}
      />
    </div>
  );
}
