import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { MessageCircle, Search, Compass, FileText, Activity, Settings, Trophy, X, ListChecks, Share2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const commands = [
  { label: "Chat", icon: MessageCircle, path: "/chat", keywords: ["chat", "ask", "help", "question"] },
  { label: "Companion", icon: Compass, path: "/coach", keywords: ["coach", "companion", "guide", "task"] },
  { label: "Dashboard", icon: Activity, path: "/dashboard", keywords: ["dashboard", "home", "overview"] },
  { label: "Sessions", icon: Activity, path: "/sessions", keywords: ["sessions", "history"] },
  { label: "Follow-ups", icon: ListChecks, path: "/followups", keywords: ["followups", "follow", "queue", "todo"] },
  { label: "Reports", icon: FileText, path: "/reports", keywords: ["reports", "daily", "analytics"] },
  { label: "Achievements", icon: Trophy, path: "/achievements", keywords: ["achievements", "badges", "progress"] },
  { label: "Sharing", icon: Share2, path: "/sharing", keywords: ["sharing", "share", "export"] },
  { label: "Settings", icon: Settings, path: "/settings", keywords: ["settings", "preferences", "config"] },
];

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "k") {
      e.preventDefault();
      setOpen((prev) => !prev);
    }
    if (e.key === "Escape") {
      setOpen(false);
    }
  }, []);

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // Close on route change
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open || !user) return null;

  const filtered = query.trim()
    ? commands.filter((c) =>
        c.label.toLowerCase().includes(query.toLowerCase()) ||
        c.keywords.some((k) => k.includes(query.toLowerCase()))
      )
    : commands;

  const go = (path: string) => {
    navigate(path);
    setOpen(false);
    setQuery("");
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter" && filtered.length > 0) {
      go(filtered[selectedIndex].path);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-start justify-center pt-[20vh]" onClick={() => setOpen(false)}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-background/60 backdrop-blur-sm" />

      {/* Palette */}
      <div
        className="relative w-full max-w-lg rounded-xl border border-border bg-card shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 border-b border-border">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Type a command or search…"
            className="flex-1 py-3 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground" aria-label="Close command palette">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-64 overflow-y-auto py-2" role="listbox">
          {filtered.length === 0 && (
            <p className="px-4 py-6 text-sm text-muted-foreground text-center">No results found</p>
          )}
          {filtered.map((cmd, index) => {
            const Icon = cmd.icon;
            const active = location.pathname === cmd.path;
            const isSelected = index === selectedIndex;
            return (
              <button
                key={cmd.path}
                onClick={() => go(cmd.path)}
                onMouseEnter={() => setSelectedIndex(index)}
                role="option"
                aria-selected={isSelected}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                  isSelected
                    ? "bg-primary/10 text-primary"
                    : active
                    ? "text-primary"
                    : "text-foreground hover:bg-secondary"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="font-medium">{cmd.label}</span>
                {active && <span className="ml-auto text-[10px] text-muted-foreground">Current</span>}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="border-t border-border px-4 py-2 flex items-center gap-4 text-[10px] text-muted-foreground">
          <span><kbd className="px-1.5 py-0.5 rounded bg-secondary text-foreground font-mono">↑↓</kbd> Navigate</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-secondary text-foreground font-mono">↵</kbd> Select</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-secondary text-foreground font-mono">Esc</kbd> Close</span>
        </div>
      </div>
    </div>
  );
}
