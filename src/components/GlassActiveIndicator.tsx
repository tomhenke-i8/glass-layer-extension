import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

type SnoozeOption = { label: string; minutes: number | null };

const SNOOZE_OPTIONS: SnoozeOption[] = [
  { label: "15 min", minutes: 15 },
  { label: "1 hour", minutes: 60 },
  { label: "Until I resume", minutes: null },
];

const STORAGE_KEY = "glassai_indicator_paused_until";
const VISIBILITY_KEY = "glassai_visibility";

export type GlassVisibility = "all" | "extension_only" | "desktop_only" | "off";

export function getGlassVisibility(): GlassVisibility {
  const val = localStorage.getItem(VISIBILITY_KEY);
  if (val === "extension_only" || val === "desktop_only" || val === "off") return val;
  return "all";
}

export function setGlassVisibility(v: GlassVisibility) {
  localStorage.setItem(VISIBILITY_KEY, v);
  window.dispatchEvent(new CustomEvent("glassai_visibility_change", { detail: v }));
}

export default function GlassActiveIndicator() {
  const [visibility, setVisibility] = useState<GlassVisibility>(getGlassVisibility);
  const [paused, setPaused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [resumeAt, setResumeAt] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Detect if running in Tauri desktop
  const isTauri = typeof window !== "undefined" && !!(window as any).__TAURI__;

  // Determine if this surface should show the indicator
  const shouldShow =
    visibility === "all" ||
    (visibility === "desktop_only" && isTauri) ||
    (visibility === "extension_only" && !isTauri); // web app shows for extension_only too (it IS the web surface)

  // Listen for visibility changes from Settings
  useEffect(() => {
    const handler = (e: Event) => {
      setVisibility((e as CustomEvent).detail as GlassVisibility);
    };
    window.addEventListener("glassai_visibility_change", handler);
    return () => window.removeEventListener("glassai_visibility_change", handler);
  }, []);

  // Load persisted pause state
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const until = parseInt(stored, 10);
      if (isNaN(until)) {
        setPaused(true);
        setResumeAt(null);
      } else if (until > Date.now()) {
        setPaused(true);
        setResumeAt(until);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, []);

  // Auto-resume timer
  useEffect(() => {
    if (!paused || resumeAt === null) return;
    const remaining = resumeAt - Date.now();
    if (remaining <= 0) {
      setPaused(false);
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    const timer = setTimeout(() => {
      setPaused(false);
      setResumeAt(null);
      localStorage.removeItem(STORAGE_KEY);
    }, remaining);
    return () => clearTimeout(timer);
  }, [paused, resumeAt]);

  // Simulate processing pulses
  useEffect(() => {
    if (paused || !shouldShow) return;
    const interval = setInterval(() => {
      setIsProcessing(true);
      setTimeout(() => setIsProcessing(false), 2000);
    }, 8000);
    return () => clearInterval(interval);
  }, [paused, shouldShow]);

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  const handleSnooze = useCallback((option: SnoozeOption) => {
    setPaused(true);
    setMenuOpen(false);
    if (option.minutes !== null) {
      const until = Date.now() + option.minutes * 60 * 1000;
      setResumeAt(until);
      localStorage.setItem(STORAGE_KEY, String(until));
    } else {
      setResumeAt(null);
      localStorage.setItem(STORAGE_KEY, "indefinite");
    }
  }, []);

  const handleResume = useCallback(() => {
    setPaused(false);
    setResumeAt(null);
    setMenuOpen(false);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  if (!shouldShow || visibility === "off") return null;

  return (
    <>
      {/* Green border — all four edges */}
      <AnimatePresence>
        {!paused && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="fixed inset-0 pointer-events-none z-[9998]"
            style={{
              boxShadow: isProcessing
                ? "inset 0 0 0 2px hsl(var(--success) / 0.7), inset 0 0 12px hsl(var(--success) / 0.15)"
                : "inset 0 0 0 1.5px hsl(var(--success) / 0.35)",
              transition: "box-shadow 0.8s ease",
            }}
          />
        )}
      </AnimatePresence>

      {/* Corner dot */}
      <div className="fixed bottom-4 right-4 z-[9999]" ref={menuRef}>
        <button
          onClick={() => {
            if (paused) {
              handleResume();
            } else {
              setMenuOpen((o) => !o);
            }
          }}
          className="group relative flex items-center justify-center w-4 h-4 rounded-full transition-all duration-300 hover:scale-150 focus:outline-none"
          style={{
            background: paused
              ? "hsl(var(--muted-foreground))"
              : "hsl(var(--success))",
            boxShadow: paused
              ? "none"
              : isProcessing
                ? "0 0 8px hsl(var(--success) / 0.8), 0 0 20px hsl(var(--success) / 0.3)"
                : "0 0 6px hsl(var(--success) / 0.4)",
          }}
          title={paused ? "Glass AI paused — click to resume" : "Glass AI active — click to pause"}
        >
          {!paused && isProcessing && (
            <span
              className="absolute inset-0 rounded-full animate-ping"
              style={{ background: "hsl(var(--success) / 0.4)" }}
            />
          )}
        </button>

        {/* Snooze menu */}
        <AnimatePresence>
          {menuOpen && !paused && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.9 }}
              transition={{ duration: 0.15 }}
              className="absolute bottom-7 right-0 mb-1 w-40 rounded-lg border border-border bg-popover p-1 shadow-xl"
            >
              <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Pause Glass
              </p>
              {SNOOZE_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => handleSnooze(opt)}
                  className="w-full rounded-md px-2 py-1.5 text-left text-xs font-medium text-foreground hover:bg-secondary transition-colors"
                >
                  {opt.label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
