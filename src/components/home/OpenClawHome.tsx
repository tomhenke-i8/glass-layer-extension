import { useState } from "react";
import { motion } from "framer-motion";
import {
  Terminal, Activity, Cpu, Zap, ChevronRight, Clock,
  Shield, AlertTriangle, Server, Code2, Search, Play
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import InlineChatSheet from "@/components/InlineChatSheet";

const SYSTEM_STATUS = [
  { label: "AGENT STATUS", value: "IDLE", color: "text-green-400" },
  { label: "SKILLS LOADED", value: "0", color: "text-red-400" },
  { label: "HEARTBEAT", value: "—", color: "text-red-400/60" },
  { label: "MEMORY", value: "0 entries", color: "text-red-400" },
];

const RECENT_RUNS = [
  { status: "No agent runs yet", time: "—", goal: "Run your first agent task to see history here" },
];

export default function OpenClawHome({ displayName }: { displayName?: string }) {
  const navigate = useNavigate();
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInitialQuery, setChatInitialQuery] = useState("");
  const [cmdInput, setCmdInput] = useState("");

  const handleCmd = (e: React.FormEvent) => {
    e.preventDefault();
    if (cmdInput.trim()) {
      setChatInitialQuery(cmdInput.trim());
      setChatOpen(true);
      setCmdInput("");
    }
  };

  return (
    <div className="space-y-6 animate-slide-up max-w-5xl mx-auto font-mono">
      {/* Header — raw, terminal-style */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="border border-red-500/30 rounded-none bg-black/40 p-4"
      >
        <div className="flex items-center gap-3 mb-2">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
            <div className="w-3 h-3 rounded-full bg-green-500/60" />
          </div>
          <span className="text-red-400/80 text-xs tracking-widest uppercase">Glass AI — OpenClaw Mode</span>
        </div>
        <div className="text-sm text-red-400/60">
          <span className="text-green-400">$</span>{" "}
          <span className="text-foreground/90">openclaw</span>{" "}
          <span className="text-red-400">--mode agent</span>{" "}
          <span className="text-muted-foreground">--safety glass</span>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Full engine access. Every config visible. Same safety guardrails as consumer mode — per-action consent, audit logging, local execution.
        </p>
      </motion.div>

      {/* System Status Grid */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-2"
      >
        {SYSTEM_STATUS.map((s) => (
          <div key={s.label} className="border border-red-500/20 bg-black/30 p-3 rounded-none">
            <span className="text-[10px] text-red-400/50 uppercase tracking-widest block mb-1">{s.label}</span>
            <span className={`text-sm font-bold ${s.color}`}>{s.value}</span>
          </div>
        ))}
      </motion.div>

      {/* Command Input */}
      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        onSubmit={handleCmd}
        className="relative border border-red-500/30 bg-black/40 rounded-none"
      >
        <div className="flex items-center px-3 py-2 border-b border-red-500/20">
          <Terminal className="h-3.5 w-3.5 text-red-400/60 mr-2" />
          <span className="text-[10px] text-red-400/50 uppercase tracking-widest">Agent Terminal</span>
        </div>
        <div className="flex items-center p-3 gap-2">
          <span className="text-green-400 text-sm">$</span>
          <input
            value={cmdInput}
            onChange={(e) => setCmdInput(e.target.value)}
            placeholder="Define goal for agent execution..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/40 outline-none font-mono"
          />
          <Button type="submit" size="sm" variant="ghost" className="text-red-400 hover:text-red-300 hover:bg-red-500/10 h-7 px-2 rounded-none">
            <Play className="h-3.5 w-3.5 mr-1" /> RUN
          </Button>
        </div>
      </motion.form>

      {/* Two-column: Agent Runs + Config */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Left: Recent Runs */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-3 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-red-400/60" />
            <h2 className="text-xs text-red-400/60 uppercase tracking-widest font-bold">Agent Run Log</h2>
          </div>
          <div className="border border-red-500/20 bg-black/30 rounded-none divide-y divide-red-500/10">
            {RECENT_RUNS.map((run, i) => (
              <div key={i} className="p-3 flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-red-400/40 mt-1.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-foreground/80 font-medium">{run.status}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{run.goal}</p>
                </div>
                <span className="text-[10px] text-muted-foreground/60 shrink-0">{run.time}</span>
              </div>
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-400/60 hover:text-red-400 hover:bg-red-500/10 rounded-none text-xs gap-1.5 w-full justify-center"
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
            <Cpu className="h-3.5 w-3.5 text-red-400/60" />
            <h2 className="text-xs text-red-400/60 uppercase tracking-widest font-bold">System Config</h2>
          </div>
          <div className="border border-red-500/20 bg-black/30 rounded-none p-3 space-y-3 text-xs">
            {[
              { key: "execution_mode", val: "local", icon: Server },
              { key: "consent_gate", val: "per-action", icon: Shield },
              { key: "safety_layer", val: "glass-guardrails", icon: AlertTriangle },
              { key: "audit_logging", val: "enabled", icon: Code2 },
              { key: "pii_redaction", val: "active", icon: Shield },
            ].map(cfg => (
              <div key={cfg.key} className="flex items-center gap-2">
                <cfg.icon className="h-3 w-3 text-red-400/40 shrink-0" />
                <span className="text-red-400/50">{cfg.key}:</span>
                <span className="text-green-400/80 ml-auto">{cfg.val}</span>
              </div>
            ))}
          </div>

          <div className="border border-red-500/20 bg-black/30 rounded-none p-3 space-y-2">
            <h3 className="text-[10px] text-red-400/50 uppercase tracking-widest">Quick Access</h3>
            {[
              { label: "Agent Runs", to: "/agent", icon: Zap },
              { label: "Scheduler", to: "/scheduling", icon: Clock },
              { label: "Entity Graph", to: "/contacts", icon: Activity },
              { label: "Config", to: "/settings", icon: Cpu },
            ].map(link => (
              <button
                key={link.label}
                onClick={() => navigate(link.to)}
                className="w-full flex items-center gap-2 p-2 text-xs text-muted-foreground hover:text-red-400 hover:bg-red-500/5 transition-colors rounded-none"
              >
                <link.icon className="h-3 w-3" />
                <span className="flex-1 text-left">{link.label}</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            ))}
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
