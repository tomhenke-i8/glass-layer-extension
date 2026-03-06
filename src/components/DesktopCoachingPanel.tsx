// Glass AI — Desktop Coaching Panel
// Uses native screen capture + active window detection + Vision AI
// Only renders inside the Tauri desktop app

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  Loader2,
  AppWindow,
  Eye,
  EyeOff,
  Sparkles,
  RefreshCw,
  Target,
  MessageSquare,
} from "lucide-react";
import { isDesktopApp, captureScreen, getActiveWindow, type ActiveWindowInfo } from "@/lib/desktop-bridge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface GuidanceResult {
  guidance: string;
  active_window: ActiveWindowInfo | null;
  analyzed_at: string;
}

export default function DesktopCoachingPanel() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeWindow, setActiveWindow] = useState<ActiveWindowInfo | null>(null);
  const [guidance, setGuidance] = useState<GuidanceResult | null>(null);
  const [userGoal, setUserGoal] = useState("");
  const [autoMode, setAutoMode] = useState(false);
  const [history, setHistory] = useState<GuidanceResult[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isDesktop = isDesktopApp();

  // Poll active window every 5 seconds when auto mode is on
  useEffect(() => {
    if (!autoMode || !isDesktop) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    const poll = async () => {
      const win = await getActiveWindow();
      if (win) {
        // Only re-analyze if window changed
        if (win.title !== activeWindow?.title) {
          setActiveWindow(win);
          await analyzeCurrentScreen(win);
        }
      }
    };

    intervalRef.current = setInterval(poll, 5000);
    poll(); // Run immediately

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoMode, activeWindow?.title, userGoal]);

  const analyzeCurrentScreen = useCallback(
    async (windowInfo?: ActiveWindowInfo | null) => {
      if (!isDesktop) return;
      setIsAnalyzing(true);
      try {
        // Step 1: Capture screenshot
        const capture = await captureScreen();
        if (!capture) {
          toast.error("Screen capture unavailable");
          return;
        }

        // Step 2: Get active window if not provided
        const win = windowInfo ?? (await getActiveWindow());
        if (win) setActiveWindow(win);

        // Step 3: Send to Vision AI
        const { data, error } = await supabase.functions.invoke("analyze-screenshot", {
          body: {
            screenshot_base64: capture.base64Png,
            active_window: win,
            user_goal: userGoal || undefined,
          },
        });

        if (error) throw error;

        const result = data as GuidanceResult;
        setGuidance(result);
        setHistory((prev) => [result, ...prev].slice(0, 10));
      } catch (err: any) {
        console.error("[Desktop Coaching] Analysis failed:", err);
        toast.error("Analysis failed: " + (err.message || "Unknown error"));
      } finally {
        setIsAnalyzing(false);
      }
    },
    [userGoal]
  );

  // Don't render outside desktop app
  if (!isDesktop) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Goal input */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 block">
          What are you trying to do?
        </label>
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Target className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
            <input
              type="text"
              value={userGoal}
              onChange={(e) => setUserGoal(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && analyzeCurrentScreen()}
              placeholder='e.g. "Change my display settings"'
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 transition-all"
              disabled={isAnalyzing}
            />
          </div>
          <button
            onClick={() => analyzeCurrentScreen()}
            disabled={isAnalyzing}
            className="px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {isAnalyzing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Camera className="w-4 h-4" />
            )}
            Analyze
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setAutoMode(!autoMode)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            autoMode
              ? "bg-primary/10 text-primary border border-primary/30"
              : "bg-secondary/60 text-muted-foreground border border-border/50 hover:bg-secondary"
          }`}
        >
          {autoMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          {autoMode ? "Auto-Watch ON" : "Auto-Watch OFF"}
        </button>

        {activeWindow && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <AppWindow className="w-3.5 h-3.5" />
            <span className="truncate max-w-[200px]">{activeWindow.title}</span>
          </div>
        )}
      </div>

      {/* Current guidance */}
      <AnimatePresence mode="wait">
        {guidance && (
          <motion.div
            key={guidance.analyzed_at}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-2xl border border-primary/20 bg-primary/5 p-5"
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-foreground">AI Guidance</h3>
                  <button
                    onClick={() => analyzeCurrentScreen()}
                    disabled={isAnalyzing}
                    className="p-1 rounded hover:bg-secondary/60 transition-colors"
                    title="Re-analyze"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-muted-foreground ${isAnalyzing ? "animate-spin" : ""}`} />
                  </button>
                </div>
                <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                  {guidance.guidance}
                </p>
                <p className="text-[10px] text-muted-foreground mt-2">
                  Analyzed at {new Date(guidance.analyzed_at).toLocaleTimeString()}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History */}
      {history.length > 1 && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
            Recent Guidance
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {history.slice(1).map((item, i) => (
              <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-secondary/20">
                <MessageSquare className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs text-foreground/80 line-clamp-2">{item.guidance}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {new Date(item.analyzed_at).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
