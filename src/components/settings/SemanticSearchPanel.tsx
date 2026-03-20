import { useState, useEffect } from "react";
import { Search, RefreshCw, Sparkles, Cloud } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export default function SemanticSearchPanel() {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [summary, setSummary] = useState("");
  const [interpretation, setInterpretation] = useState<any>(null);

  const doSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setSummary("");
    setResults([]);
    setInterpretation(null);
    try {
      const { data, error } = await supabase.functions.invoke("semantic-search", {
        body: { query: query.trim(), limit: 20 },
      });
      if (error) throw error;
      setResults(data?.results || []);
      setSummary(data?.summary || "");
      setInterpretation(data?.interpretation || null);
    } catch (e: any) {
      setSummary("Search failed: " + (e.message || "Unknown error"));
    } finally {
      setSearching(false);
    }
  };

  const typeIcons: Record<string, string> = {
    email: "📧", phone: "📱", name: "👤", company: "🏢", address: "📍",
    formvalue: "📝", vin: "🚗", ein: "🏛️", mrn: "🏥", routing: "🏦",
    course: "🎓", case_number: "📋", reference: "📋", order: "🛒", policy: "📄",
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Second Brain Search</h3>
        <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">AI-Powered</span>
      </div>
      <p className="text-[11px] text-muted-foreground mb-3">
        Ask natural language questions about your digital memory — "What was that booking confirmation from last Tuesday?" or "What's John's email?"
      </p>
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doSearch()}
            placeholder="Ask your Second Brain..."
            className="w-full pl-8 pr-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <button
          onClick={doSearch}
          disabled={searching || !query.trim()}
          className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-1.5"
        >
          {searching ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          Search
        </button>
      </div>

      {summary && (
        <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 mb-3">
          <p className="text-xs text-foreground leading-relaxed">{summary}</p>
        </div>
      )}

      {interpretation && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {interpretation.types?.map((t: string) => (
            <span key={t} className="text-[10px] bg-secondary px-2 py-0.5 rounded-full text-muted-foreground">{typeIcons[t] || "📄"} {t}</span>
          ))}
          {interpretation.timeframe && interpretation.timeframe !== "all" && (
            <span className="text-[10px] bg-secondary px-2 py-0.5 rounded-full text-muted-foreground">🕐 {interpretation.timeframe}</span>
          )}
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-1.5 max-h-64 overflow-y-auto">
          {results.map((r: any, idx: number) => (
            <div key={r.id || idx} className="flex items-center gap-3 p-2.5 rounded-lg bg-secondary/30 border border-border/50 hover:bg-secondary/50 transition-colors">
              <span className="text-base">{typeIcons[r.type] || "📄"}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <code className="text-[11px] text-primary/90 truncate">{r.value}</code>
                  <span className="text-[9px] text-muted-foreground/60 uppercase tracking-wider shrink-0">{r.type}</span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  {r.label && <span className="text-[10px] text-muted-foreground truncate">{r.label}</span>}
                  <span className="text-[9px] text-muted-foreground/50">·</span>
                  <span className="text-[9px] text-muted-foreground truncate">{r.domain || "unknown"}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
