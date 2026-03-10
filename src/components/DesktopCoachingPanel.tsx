// Glass AI — Desktop Coaching Panel
// Uses native screen capture + active window detection + Vision AI
// Projects guidance onto the native overlay window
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
  RotateCcw,
  Route,
  Save,
  CheckCircle2,
  Layers,
  X,
} from "lucide-react";
import { isDesktopApp, captureScreen, getActiveWindow, type ActiveWindowInfo } from "@/lib/desktop-bridge";
import { showGuidanceBanner, hideOverlay } from "@/lib/desktop-overlay";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface GuidanceResult {
  guidance: string;
  active_window: ActiveWindowInfo | null;
  analyzed_at: string;
}

export default function DesktopCoachingPanel() {
  const { user } = useAuth();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeWindow, setActiveWindow] = useState<ActiveWindowInfo | null>(null);
  const [guidance, setGuidance] = useState<GuidanceResult | null>(null);
  const [userGoal, setUserGoal] = useState("");
  const [autoMode, setAutoMode] = useState(false); // Off by default — user must enable per-site
  const [overlayMode, setOverlayMode] = useState(false);
  const [history, setHistory] = useState<GuidanceResult[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionStartRef = useRef<Date | null>(null);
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
        if (win.title !== activeWindow?.title) {
          setActiveWindow(win);
          await analyzeCurrentScreen(win);
        }
      }
    };

    intervalRef.current = setInterval(poll, 30000); // 30s to conserve AI credits
    poll();

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoMode, activeWindow?.title, userGoal]);

  // Persist coaching session to database
  const persistSession = useCallback(
    async (guidanceHistory: GuidanceResult[]) => {
      if (!user || guidanceHistory.length === 0) return;

      const duration = sessionStartRef.current
        ? Math.round((Date.now() - sessionStartRef.current.getTime()) / 1000)
        : 0;

      const sessionData = {
        user_id: user.id,
        goal: userGoal || "Desktop coaching session",
        url: `desktop://${activeWindow?.processName || "unknown"}`,
        title: activeWindow?.title || "Desktop Session",
        steps_json: guidanceHistory.map((g, i) => ({
          step: i + 1,
          guidance: g.guidance,
          window: g.active_window?.title || null,
          timestamp: g.analyzed_at,
        })),
        total_steps: guidanceHistory.length,
        completed_steps: guidanceHistory.length,
        duration_seconds: duration,
        result: "completed",
        tags: ["desktop", activeWindow?.processName || "unknown"].filter(Boolean),
      };

      try {
        if (sessionId) {
          await supabase
            .from("coaching_sessions")
            .update(sessionData)
            .eq("id", sessionId);
        } else {
          const { data, error } = await supabase
            .from("coaching_sessions")
            .insert(sessionData)
            .select("id")
            .single();
          if (error) throw error;
          if (data) setSessionId(data.id);
        }
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2000);
        toast.success("Session saved");
      } catch (err: any) {
        console.error("[Desktop Coaching] Save failed:", err);
        toast.error("Failed to save session");
      }
    },
    [user, userGoal, activeWindow, sessionId]
  );

  const analyzeCurrentScreen = useCallback(
    async (windowInfo?: ActiveWindowInfo | null, requestType?: "retry" | "alternative") => {
      if (!isDesktop) return;
      setIsAnalyzing(true);

      // Start session timer on first analysis
      if (!sessionStartRef.current) {
        sessionStartRef.current = new Date();
      }

      try {
        const capture = await captureScreen();
        if (!capture) {
          toast.error("Screen capture unavailable");
          return;
        }

        const win = windowInfo ?? (await getActiveWindow());
        if (win) setActiveWindow(win);

        // Modify goal based on request type
        let effectiveGoal = userGoal || undefined;
        if (requestType === "retry" && guidance) {
          effectiveGoal = `${userGoal || "Help me"}. My previous attempt didn't work. The previous guidance was: "${guidance.guidance}". Please provide different, more specific instructions.`;
        } else if (requestType === "alternative" && guidance) {
          effectiveGoal = `${userGoal || "Help me"}. I want an ALTERNATIVE approach. The previous suggestion was: "${guidance.guidance}". Please suggest a completely different method to achieve the same goal.`;
        }

        const { data, error } = await supabase.functions.invoke("analyze-screenshot", {
          body: {
            screenshot_base64: capture.base64Png,
            active_window: win,
            user_goal: effectiveGoal,
          },
        });

        if (error) throw error;

        const result = data as GuidanceResult;
        setGuidance(result);
        setHistory((prev) => [result, ...prev].slice(0, 20));

        // Project guidance onto native overlay if overlay mode is on
        if (overlayMode && result.guidance) {
          await showGuidanceBanner(result.guidance);
        }
      } catch (err: any) {
        console.error("[Desktop Coaching] Analysis failed:", err);
        toast.error("Analysis failed: " + (err.message || "Unknown error"));
      } finally {
        setIsAnalyzing(false);
      }
    },
    [userGoal, guidance, overlayMode]
  );

  // Clean up overlay on unmount
  useEffect(() => {
    return () => {
      if (overlayMode) hideOverlay();
    };
  }, [overlayMode]);

  // Toggle overlay mode
  const toggleOverlay = useCallback(async () => {
    if (overlayMode) {
      await hideOverlay();
      setOverlayMode(false);
      toast.info("Overlay dismissed");
    } else {
      setOverlayMode(true);
      // If we have existing guidance, show it immediately
      if (guidance?.guidance) {
        await showGuidanceBanner(guidance.guidance);
      }
      toast.success("Overlay active — guidance will appear on top of other apps");
    }
  }, [overlayMode, guidance]);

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
      <div className="flex items-center gap-3 flex-wrap">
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

        <button
          onClick={toggleOverlay}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            overlayMode
              ? "bg-primary/10 text-primary border border-primary/30"
              : "bg-secondary/60 text-muted-foreground border border-border/50 hover:bg-secondary"
          }`}
        >
          {overlayMode ? <X className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
          {overlayMode ? "Overlay ON" : "Overlay OFF"}
        </button>

        {activeWindow && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <AppWindow className="w-3.5 h-3.5" />
            <span className="truncate max-w-[200px]">{activeWindow.title}</span>
          </div>
        )}

        {/* Save session button */}
        {history.length > 0 && (
          <button
            onClick={() => persistSession(history)}
            className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-secondary/60 text-muted-foreground border border-border/50 hover:bg-secondary hover:text-foreground transition-all"
          >
            {isSaved ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {isSaved ? "Saved" : "Save Session"}
          </button>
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

                {/* Retry + Alternative Path buttons */}
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border/30">
                  <button
                    onClick={() => analyzeCurrentScreen(undefined, "retry")}
                    disabled={isAnalyzing}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-secondary/60 text-muted-foreground border border-border/50 hover:bg-secondary hover:text-foreground transition-all disabled:opacity-50"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Retry — Didn't Work
                  </button>
                  <button
                    onClick={() => analyzeCurrentScreen(undefined, "alternative")}
                    disabled={isAnalyzing}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-secondary/60 text-muted-foreground border border-border/50 hover:bg-secondary hover:text-foreground transition-all disabled:opacity-50"
                  >
                    <Route className="w-3 h-3" />
                    Alternative Path
                  </button>
                </div>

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
