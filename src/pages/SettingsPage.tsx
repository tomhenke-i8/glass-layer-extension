import { useState, useEffect } from "react";
import { Settings, Shield, Bell, Palette, Keyboard, Globe, Download, Eye, EyeOff, Lock, Database, Server, Trash2, ClipboardList, Brain, RefreshCw, Search, Filter, FileDown, Cloud, CloudOff, Sparkles, Link2, Zap, Layers, RotateCcw, MonitorSmartphone } from "lucide-react";
import SetPasswordSection from "@/components/settings/SetPasswordSection";
import TaskProfileManager from "@/components/settings/TaskProfileManager";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { type GlassVisibility, getGlassVisibility, setGlassVisibility } from "@/components/GlassActiveIndicator";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";

type PrivacyTier = "local" | "encrypted" | "enterprise";
type AiStyle = "concise" | "verbose";

interface CapturedValue {
  value: string;
  type: string;
  label: string;
  sourceUrl: string;
  sourceTitle: string;
  capturedAt: number;
  expiresAt: number;
}

interface BehavioralObservation {
  id?: number;
  type: string;
  value: string;
  label: string;
  domain: string;
  sourceUrl: string;
  sourceTitle: string;
  capturedAt: number;
  expiresAt: number;
  fieldName?: string;
  fieldType?: string;
}

// ===== Semantic Search (Second Brain Query) =====
function SemanticSearchPanel() {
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
        Ask natural language questions about your digital memory — "What was that confirmation number from Delta?" or "What's John's email?"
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

// ===== Cross-Product Bridge Status =====
function CrossProductBridge() {
  const [products, setProducts] = useState<string[]>([]);
  const [bridging, setBridging] = useState(false);
  const [bridgedCount, setBridgedCount] = useState<number | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [sharedCount, setSharedCount] = useState<number | null>(null);

  useEffect(() => {
    loadProducts();
    loadSyncStatus();
  }, []);

  const loadProducts = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("bridge-memory", {
        body: { action: "products" },
      });
      if (!error && data?.products) setProducts(data.products);
    } catch { /* silent */ }
  };

  const loadSyncStatus = async () => {
    try {
      const { data, error, count } = await supabase
        .from("shared_memory")
        .select("created_at", { count: "exact" })
        .order("created_at", { ascending: false })
        .limit(1);
      if (!error) {
        setSharedCount(count || 0);
        if (data && data.length > 0) {
          setLastSyncTime(data[0].created_at);
        }
      }
    } catch { /* silent */ }
  };

  const bridgeData = async () => {
    setBridging(true);
    try {
      const { data, error } = await supabase.functions.invoke("bridge-memory", {
        body: { action: "bridge_from_behavioral" },
      });
      if (!error && data) {
        setBridgedCount(data.bridged || 0);
        loadProducts();
        loadSyncStatus();
      }
    } catch { /* silent */ }
    setBridging(false);
  };

  const productLabels: Record<string, { name: string; icon: string }> = {
    glassai: { name: "Glass AI", icon: "🔮" },
    portalhub: { name: "PortalHub", icon: "🧠" },
    vtb: { name: "Virtual Team Builder", icon: "🤖" },
    innov8: { name: "Innov8 Hub", icon: "🚀" },
    "5500insights": { name: "5500 Insights", icon: "📊" },
  };

  const formatSyncTime = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const isSynced = (sharedCount ?? 0) > 0;

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Cross-Product Intelligence</h3>
          {isSynced ? (
            <span className="text-[10px] bg-green-500/10 text-green-400 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
              <Cloud className="w-3 h-3" /> Synced
            </span>
          ) : (
            <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
              <CloudOff className="w-3 h-3" /> Not synced
            </span>
          )}
        </div>
        <button
          onClick={bridgeData}
          disabled={bridging}
          className="text-[11px] text-primary hover:text-primary/80 flex items-center gap-1 transition-colors disabled:opacity-50"
        >
          <Zap className={`w-3 h-3 ${bridging ? "animate-spin" : ""}`} />
          Sync to Bridge
        </button>
      </div>
      <p className="text-[11px] text-muted-foreground mb-3">
        Share your Glass AI observations across your product ecosystem. Data captured here becomes available in PortalHub, Virtual Team Builder, and other connected products.
      </p>

      {/* Sync status details */}
      <div className="flex items-center gap-4 mb-3 text-[10px] text-muted-foreground">
        {sharedCount !== null && (
          <span>{sharedCount} observations bridged</span>
        )}
        {lastSyncTime && (
          <span>Last sync: {formatSyncTime(lastSyncTime)}</span>
        )}
        {!isSynced && (
          <span className="text-amber-400">Click "Sync to Bridge" to share observations with your ecosystem</span>
        )}
      </div>

      {bridgedCount !== null && (
        <div className="p-2 rounded-lg bg-primary/5 border border-primary/20 mb-3 text-xs text-primary">
          ✓ Bridged {bridgedCount} observations to the shared data layer
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {products.length > 0 ? products.map(p => {
          const info = productLabels[p] || { name: p, icon: "📦" };
          return (
            <span key={p} className="text-[11px] bg-primary/10 text-primary px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5">
              {info.icon} {info.name}
            </span>
          );
        }) : (
          <span className="text-[11px] text-muted-foreground">No products connected yet. Sync to start bridging.</span>
        )}
      </div>
    </div>
  );
}

// ===== P2 Memory Viewer =====
function BehavioralMemoryViewer() {
  const [observations, setObservations] = useState<BehavioralObservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>("all");
  const [filterDomain, setFilterDomain] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [cloudStats, setCloudStats] = useState<{ total: number; byType: Record<string, number> } | null>(null);

  const loadFromIndexedDB = () => {
    setLoading(true);
    try {
      const chromeObj = (window as any).chrome;
      if (chromeObj?.runtime?.sendMessage) {
        chromeObj.runtime.sendMessage({ type: "GET_BEHAVIORAL_MEMORY" }, (response: any) => {
          if (response?.observations) {
            setObservations(response.observations);
          }
          setLoading(false);
        });
      } else {
        // Fallback: try loading from cloud
        loadFromCloud();
      }
    } catch {
      loadFromCloud();
    }
  };

  const loadFromCloud = async () => {
    try {
      const { data, error } = await supabase
        .from("behavioral_memory")
        .select("*")
        .gt("expires_at", new Date().toISOString())
        .order("captured_at", { ascending: false })
        .limit(500);

      if (!error && data) {
        setObservations(data.map((d: any) => ({
          id: d.id,
          type: d.type,
          value: d.value,
          label: d.label || "",
          domain: d.domain || "",
          sourceUrl: d.source_url || "",
          sourceTitle: d.source_title || "",
          capturedAt: new Date(d.captured_at).getTime(),
          expiresAt: new Date(d.expires_at).getTime(),
          fieldName: d.field_name,
          fieldType: d.field_type,
        })));
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  const loadCloudStats = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data, error } = await supabase.functions.invoke("sync-memory", {
        body: { action: "stats" },
      });
      if (!error && data) setCloudStats(data);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadFromIndexedDB();
    loadCloudStats();
  }, []);

  const triggerSync = async () => {
    setSyncing(true);
    try {
      const chromeObj = (window as any).chrome;
      if (chromeObj?.runtime?.sendMessage) {
        chromeObj.runtime.sendMessage({ type: "TRIGGER_CLOUD_SYNC" }, () => {
          setTimeout(() => {
            loadFromIndexedDB();
            loadCloudStats();
            setSyncing(false);
          }, 2000);
        });
      } else {
        setSyncing(false);
      }
    } catch {
      setSyncing(false);
    }
  };

  const clearAll = () => {
    try {
      const chromeObj = (window as any).chrome;
      if (chromeObj?.runtime?.sendMessage) {
        chromeObj.runtime.sendMessage({ type: "CLEAR_BEHAVIORAL_MEMORY" }, () => {
          setObservations([]);
        });
      }
    } catch {
      // silent
    }
  };

  const deleteEntry = (id: number) => {
    try {
      const chromeObj = (window as any).chrome;
      if (chromeObj?.runtime?.sendMessage) {
        chromeObj.runtime.sendMessage({ type: "DELETE_BEHAVIORAL_ENTRY", id }, () => {
          setObservations(prev => prev.filter(o => o.id !== id));
        });
      }
    } catch {
      // silent
    }
  };

  const exportData = () => {
    const json = JSON.stringify(observations, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `glass-ai-memory-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Derive unique types and domains
  const types = Array.from(new Set(observations.map(o => o.type)));
  const domains = Array.from(new Set(observations.map(o => o.domain).filter(Boolean)));

  // Filter
  const filtered = observations.filter(o => {
    if (filterType !== "all" && o.type !== filterType) return false;
    if (filterDomain !== "all" && o.domain !== filterDomain) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        o.value.toLowerCase().includes(q) ||
        o.label.toLowerCase().includes(q) ||
        o.domain.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const typeIcons: Record<string, string> = {
    email: "📧", phone: "📱", name: "👤", company: "🏢", address: "📍",
    formvalue: "📝", vin: "🚗", ein: "🏛️", mrn: "🏥", routing: "🏦",
    course: "🎓", case_number: "📋",
  };

  const formatAge = (ts: number) => {
    const hours = Math.floor((Date.now() - ts) / 3600000);
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return "Yesterday";
    return `${days}d ago`;
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Behavioral Memory</h3>
          <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
            {filtered.length}{observations.length !== filtered.length ? ` / ${observations.length}` : ""}
          </span>
          {cloudStats && (
            <span className="text-[10px] bg-accent/10 text-accent-foreground px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
              <Cloud className="w-3 h-3" /> {cloudStats.total} synced
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={triggerSync} disabled={syncing} className="text-[11px] text-primary hover:text-primary/80 flex items-center gap-1 transition-colors disabled:opacity-50">
            <RefreshCw className={`w-3 h-3 ${syncing ? "animate-spin" : ""}`} />
            Sync
          </button>
          <button onClick={exportData} className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
            <FileDown className="w-3 h-3" />
            Export
          </button>
          {observations.length > 0 && (
            <button onClick={clearAll} className="text-[11px] text-destructive hover:text-destructive/80 flex items-center gap-1 transition-colors">
              <Trash2 className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex gap-2 mb-3">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search values, labels..."
            className="w-full pl-7 pr-3 py-1.5 rounded-lg bg-secondary/60 border border-border/50 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-2 py-1.5 rounded-lg bg-secondary/60 border border-border/50 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
        >
          <option value="all">All types</option>
          {types.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          value={filterDomain}
          onChange={(e) => setFilterDomain(e.target.value)}
          className="px-2 py-1.5 rounded-lg bg-secondary/60 border border-border/50 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 max-w-[140px]"
        >
          <option value="all">All domains</option>
          {domains.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {loading ? (
        <p className="text-xs text-muted-foreground py-4 text-center">Loading behavioral memory…</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-xs text-muted-foreground">
            {observations.length === 0 ? "No behavioral observations stored yet." : "No results match your filters."}
          </p>
          <p className="text-[10px] text-muted-foreground/60 mt-1">
            Glass AI passively captures structured data (names, emails, companies, form values) as you browse — enabling Universal Form Intelligence across sites.
          </p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-72 overflow-y-auto">
          {filtered.map((obs, idx) => (
            <div key={obs.id || idx} className="flex items-center gap-3 p-2.5 rounded-lg bg-secondary/30 border border-border/50 group hover:bg-secondary/50 transition-colors">
              <span className="text-base">{typeIcons[obs.type] || "📄"}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <code className="text-[11px] text-primary/90 truncate">{obs.value}</code>
                  <span className="text-[9px] text-muted-foreground/60 uppercase tracking-wider shrink-0">{obs.type}</span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  {obs.label && <span className="text-[10px] text-muted-foreground truncate">{obs.label}</span>}
                  <span className="text-[9px] text-muted-foreground/50">·</span>
                  <span className="text-[9px] text-muted-foreground truncate">{obs.domain}</span>
                  <span className="text-[9px] text-muted-foreground/50">·</span>
                  <span className="text-[9px] text-muted-foreground">{formatAge(obs.capturedAt)}</span>
                </div>
              </div>
              {obs.id != null && (
                <button
                  onClick={() => deleteEntry(obs.id!)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ===== Captured Values (P0/P1 short-term) =====
function CapturedValuesSection() {
  const [values, setValues] = useState<CapturedValue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const chromeObj = (window as any).chrome;
      if (chromeObj?.storage?.session) {
        chromeObj.storage.session.get("capturedValues", (result: any) => {
          const all = (result?.capturedValues || []) as CapturedValue[];
          const now = Date.now();
          setValues(all.filter((v: CapturedValue) => v.expiresAt > now));
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  }, []);

  const deleteValue = (idx: number) => {
    const updated = values.filter((_, i) => i !== idx);
    setValues(updated);
    try {
      (window as any).chrome?.storage?.session?.set?.({ capturedValues: updated });
    } catch {}
  };

  const clearAll = () => {
    setValues([]);
    try {
      (window as any).chrome?.storage?.session?.set?.({ capturedValues: [] });
    } catch {}
  };

  const typeIcons: Record<string, string> = {
    otp: "🔑",
    reference: "📋",
    apikey: "🔐",
    temppass: "🔒",
    config: "⚙️",
  };

  const formatTimeLeft = (expiresAt: number) => {
    const ms = expiresAt - Date.now();
    if (ms <= 0) return "Expired";
    const mins = Math.floor(ms / 60000);
    if (mins < 60) return `${mins}m left`;
    return `${Math.floor(mins / 60)}h ${mins % 60}m left`;
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Captured Values</h3>
          {values.length > 0 && (
            <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">{values.length}</span>
          )}
        </div>
        {values.length > 0 && (
          <button
            onClick={clearAll}
            className="text-[11px] text-destructive hover:text-destructive/80 flex items-center gap-1 transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            Clear All
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-xs text-muted-foreground">Loading…</p>
      ) : values.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-xs text-muted-foreground">No captured values stored.</p>
          <p className="text-[10px] text-muted-foreground/60 mt-1">
            Glass AI captures OTPs, reference numbers, API keys, and config values as you browse — then suggests them when matching fields appear.
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {values.map((v, idx) => (
            <div key={idx} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 border border-border/50 group">
              <span className="text-lg">{typeIcons[v.type] || "📄"}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-foreground truncate">{v.label}</span>
                  <span className="text-[9px] text-muted-foreground/60 uppercase tracking-wider">{v.type}</span>
                </div>
                <code className="text-[11px] text-primary/80 block truncate mt-0.5">
                  {v.value.length > 40 ? v.value.slice(0, 37) + "…" : v.value}
                </code>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[9px] text-muted-foreground truncate">{v.sourceTitle || v.sourceUrl}</span>
                  <span className="text-[9px] text-muted-foreground/50">·</span>
                  <span className="text-[9px] text-muted-foreground">{formatTimeLeft(v.expiresAt)}</span>
                </div>
              </div>
              <button
                onClick={() => deleteValue(idx)}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ===== Experience Tier Override =====
function ExperienceTierControl() {
  const [currentTier, setCurrentTier] = useState<string>("auto");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("profiles")
        .select("experience_tier")
        .eq("user_id", user.id)
        .single();
      if (data?.experience_tier) setCurrentTier(data.experience_tier);
    })();
  }, []);

  const updateTier = async (tier: string) => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }
    await supabase.from("profiles").update({ experience_tier: tier } as any).eq("user_id", user.id);
    setCurrentTier(tier);
    setSaving(false);
    window.location.reload();
  };

  const tiers = [
    { key: "auto", label: "Auto-detect", desc: "System determines your tier based on session count" },
    { key: "new", label: "Simplified", desc: "Minimal UI — only essential navigation" },
    { key: "intermediate", label: "Standard", desc: "Sessions, reports, and extension management" },
    { key: "power", label: "Power User", desc: "All features unlocked including achievements and sharing" },
  ];

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Layers className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Experience Level</h3>
      </div>
      <p className="text-xs text-muted-foreground mb-3">
        Control how much of the interface is visible. By default, features unlock as you complete more tasks.
      </p>
      <div className="space-y-2">
        {tiers.map((t) => (
          <button
            key={t.key}
            onClick={() => updateTier(t.key)}
            disabled={saving}
            className={`w-full text-left p-3 rounded-lg border transition-all ${
              currentTier === t.key
                ? "border-primary bg-primary/5"
                : "border-border bg-secondary/20 hover:border-border/80"
            }`}
          >
            <p className={`text-sm font-medium ${currentTier === t.key ? "text-primary" : "text-foreground"}`}>
              {t.label}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{t.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [aiStyle, setAiStyle] = useState<AiStyle>("concise");
  const [privacyTier, setPrivacyTier] = useState<PrivacyTier>("encrypted");
  const [reportTime, setReportTime] = useState("18:00");
  const [hipaaMode, setHipaaMode] = useState(false);
  const [autoMasking, setAutoMasking] = useState(true);
  const [secondBrain, setSecondBrain] = useState(true);
  const [retentionDays, setRetentionDays] = useState(30);
  const [fontSize, setFontSize] = useState<"small" | "medium" | "large">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("glass-font-size") as "small" | "medium" | "large") || "medium";
    }
    return "medium";
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("font-small", "font-large");
    if (fontSize === "small") root.classList.add("font-small");
    if (fontSize === "large") root.classList.add("font-large");
    localStorage.setItem("glass-font-size", fontSize);
  }, [fontSize]);

  const privacyTiers: { key: PrivacyTier; label: string; icon: React.ElementType; desc: string }[] = [
    { key: "local", label: "Local Only", icon: Lock, desc: "All processing stays on your device. No data sent to cloud. Maximum privacy." },
    { key: "encrypted", label: "Encrypted Cloud", icon: Server, desc: "Encrypted data synced to cloud for cross-device access. PII auto-redacted before transmission." },
    { key: "enterprise", label: "Enterprise / HIPAA", icon: Shield, desc: "Full compliance mode. SOC 2 + HIPAA. Audit trails, role-based access, DLP policies." },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          <span className="text-primary">Settings</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Customize your Glass AI experience</p>
      </div>

      {/* AI Style */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Settings className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">AI Coaching Style</h3>
        </div>
        <div className="flex gap-3">
          {(["concise", "verbose"] as const).map((style) => (
            <button
              key={style}
              onClick={() => setAiStyle(style)}
              className={`flex-1 py-3 rounded-lg text-sm font-medium capitalize transition-all ${
                aiStyle === style
                  ? "bg-primary/10 text-primary border border-primary/30"
                  : "bg-secondary/40 text-muted-foreground hover:text-foreground"
              }`}
            >
              {style}
            </button>
          ))}
        </div>
      </div>

      {/* Font Size */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Palette className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Font Size</h3>
        </div>
        <div className="flex gap-3">
          {(["small", "medium", "large"] as const).map((size) => (
            <button
              key={size}
              onClick={() => setFontSize(size)}
              className={`flex-1 py-3 rounded-lg font-medium capitalize transition-all ${
                fontSize === size
                  ? "bg-primary/10 text-primary border border-primary/30"
                  : "bg-secondary/40 text-muted-foreground hover:text-foreground"
              }`}
              style={{ fontSize: size === "small" ? "0.75rem" : size === "large" ? "1rem" : "0.875rem" }}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Glass Visibility */}
      <GlassVisibilitySection />

      {/* Reset Welcome Card */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-2">
          <RotateCcw className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Welcome Card</h3>
        </div>
        <p className="text-[11px] text-muted-foreground mb-3">
          Show the welcome introduction card on your dashboard again.
        </p>
        <button
          onClick={() => {
            localStorage.removeItem("glass-welcome-dismissed");
            alert("Welcome card will appear next time you visit the Dashboard.");
          }}
          className="px-4 py-2 rounded-lg bg-secondary/60 text-sm text-foreground hover:bg-secondary transition-colors"
        >
          Show Welcome Card Again
        </button>
      </div>

      {/* Experience Tier Override */}
      <ExperienceTierControl />

      {/* Set Password for Desktop */}
      <SetPasswordSection />

      {/* Privacy Tiers */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Privacy Tier</h3>
        </div>
        <div className="space-y-3">
          {privacyTiers.map((tier) => {
            const Icon = tier.icon;
            return (
              <button
                key={tier.key}
                onClick={() => setPrivacyTier(tier.key)}
                className={`w-full text-left p-4 rounded-lg border transition-all ${
                  privacyTier === tier.key
                    ? "border-primary bg-primary/5"
                    : "border-border bg-secondary/20 hover:border-border/80"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    privacyTier === tier.key ? "bg-primary/20" : "bg-muted"
                  }`}>
                    <Icon className={`w-4 h-4 ${privacyTier === tier.key ? "text-primary" : "text-muted-foreground"}`} />
                  </div>
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${privacyTier === tier.key ? "text-primary" : "text-foreground"}`}>
                      {tier.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">{tier.desc}</p>
                  </div>
                  <div className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                    privacyTier === tier.key ? "border-primary bg-primary" : "border-muted-foreground/40"
                  }`}>
                    {privacyTier === tier.key && (
                      <div className="w-full h-full flex items-center justify-center text-primary-foreground text-[8px]">✓</div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Data Protection Controls */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Eye className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Data Protection</h3>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-foreground">PII Auto-Masking</p>
              <p className="text-[10px] text-muted-foreground">Automatically detect and redact SSNs, emails, phone numbers, credit cards</p>
            </div>
            <button
              onClick={() => setAutoMasking(!autoMasking)}
              className={`relative w-11 h-6 rounded-full transition-colors ${autoMasking ? "bg-primary" : "bg-muted"}`}
            >
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-card shadow transition-transform ${autoMasking ? "left-[22px]" : "left-0.5"}`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-foreground">HIPAA Compliance Mode</p>
              <p className="text-[10px] text-muted-foreground">Auto-mask PHI (health data), enable audit logging, enforce encryption</p>
            </div>
            <button
              onClick={() => setHipaaMode(!hipaaMode)}
              className={`relative w-11 h-6 rounded-full transition-colors ${hipaaMode ? "bg-primary" : "bg-muted"}`}
            >
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-card shadow transition-transform ${hipaaMode ? "left-[22px]" : "left-0.5"}`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-foreground">Second Brain (Passive Capture)</p>
              <p className="text-[10px] text-muted-foreground">Capture browsing activity for queryable memory and daily synthesis</p>
            </div>
            <button
              onClick={() => setSecondBrain(!secondBrain)}
              className={`relative w-11 h-6 rounded-full transition-colors ${secondBrain ? "bg-primary" : "bg-muted"}`}
            >
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-card shadow transition-transform ${secondBrain ? "left-[22px]" : "left-0.5"}`} />
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-foreground">Local Data Retention</p>
              <span className="text-xs text-muted-foreground">{retentionDays} days</span>
            </div>
            <input
              type="range"
              min={7}
              max={90}
              value={retentionDays}
              onChange={(e) => setRetentionDays(Number(e.target.value))}
              className="w-full accent-primary"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
              <span>7 days</span>
              <span>90 days</span>
            </div>
          </div>
        </div>
      </div>

      {/* Report */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Daily Report</h3>
        </div>
        <div className="flex items-center gap-4">
          <label className="text-sm text-muted-foreground">Deliver at:</label>
          <input
            type="time"
            value={reportTime}
            onChange={(e) => setReportTime(e.target.value)}
            className="px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
      </div>

      {/* Hotkey */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Keyboard className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Hotkey</h3>
        </div>
        <div className="flex items-center gap-2">
          <kbd className="px-3 py-1.5 rounded-lg bg-secondary text-foreground font-mono text-sm">Ctrl</kbd>
          <span className="text-muted-foreground">+</span>
          <kbd className="px-3 py-1.5 rounded-lg bg-secondary text-foreground font-mono text-sm">Shift</kbd>
          <span className="text-muted-foreground">+</span>
          <kbd className="px-3 py-1.5 rounded-lg bg-secondary text-foreground font-mono text-sm">U</kbd>
        </div>
      </div>

      {/* Extension Download */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Download className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Chrome Extension</h3>
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          Install Glass AI as a Chrome extension for in-page coaching, highlights, and smart suggestions.
        </p>
        <Link
          to="/download"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Download Extension
        </Link>
      </div>

      {/* Reconfigure Onboarding */}
      <ReconfigureSection />

      {/* Task Profiles */}
      <TaskProfileManager />

      {/* Semantic Search */}
      <SemanticSearchPanel />

      {/* Cross-Product Bridge */}
      <CrossProductBridge />

      {/* P2 Behavioral Memory Viewer */}
      <BehavioralMemoryViewer />

      {/* Captured Values (Extension Memory) */}
      <CapturedValuesSection />

      {/* Theme & Language */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-2">
            <Palette className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Theme</h3>
          </div>
          <p className="text-xs text-muted-foreground">Dark (default)</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-2">
            <Globe className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Language</h3>
          </div>
          <p className="text-xs text-muted-foreground">English</p>
        </div>
      </div>
    </div>
  );
}

// ===== Glass Visibility Control =====
function GlassVisibilitySection() {
  const [current, setCurrent] = useState<GlassVisibility>(getGlassVisibility);

  const options: { key: GlassVisibility; label: string; desc: string; icon: string }[] = [
    { key: "all", label: "All Surfaces", desc: "Show indicator on web app, extension, and desktop", icon: "🌐" },
    { key: "extension_only", label: "Extension Only", desc: "Show only on browser pages via the extension", icon: "🧩" },
    { key: "desktop_only", label: "Desktop Only", desc: "Show only in the Tauri desktop app", icon: "🖥️" },
    { key: "off", label: "Off", desc: "Hide the active indicator everywhere", icon: "⊘" },
  ];

  const handleSelect = (key: GlassVisibility) => {
    setCurrent(key);
    setGlassVisibility(key);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 mb-2">
        <MonitorSmartphone className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Glass Visibility</h3>
      </div>
      <p className="text-[11px] text-muted-foreground mb-4">
        Control where the green active indicator border and corner dot appear.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {options.map((opt) => (
          <button
            key={opt.key}
            onClick={() => handleSelect(opt.key)}
            className={`text-left p-3 rounded-lg border transition-all ${
              current === opt.key
                ? "border-primary bg-primary/5"
                : "border-border bg-secondary/20 hover:border-border/80"
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="text-base">{opt.icon}</span>
              <span className={`text-xs font-medium ${current === opt.key ? "text-primary" : "text-foreground"}`}>
                {opt.label}
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">{opt.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

// ===== Reconfigure Onboarding =====
function ReconfigureSection() {
  const [showWizard, setShowWizard] = useState(false);
  const { preferences, savePreferences, isSaving } = useUserPreferences();

  const labels: Record<string, string> = {
    always_on: "Always Watching",
    on_demand: "Only When Asked",
    companion: "Companion",
    copilot: "Co-pilot",
    autopilot: "Autopilot",
    local: "Local Only",
    encrypted: "Cloud Sync",
    enterprise: "Enterprise",
    daily: "Daily",
    weekly: "Weekly",
    biweekly: "Every Other Day",
    none: "None",
  };

  return (
    <>
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Companion Configuration</h3>
          </div>
          <button
            onClick={() => setShowWizard(true)}
            className="text-xs text-primary hover:text-primary/80 font-medium transition-colors"
          >
            Reconfigure
          </button>
        </div>
        {preferences ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: "Monitoring", value: labels[preferences.monitoring_mode] || preferences.monitoring_mode },
              { label: "Autonomy", value: labels[preferences.consent_tier] || preferences.consent_tier },
              { label: "Storage", value: labels[preferences.privacy_mode] || preferences.privacy_mode },
              { label: "Reports", value: labels[preferences.report_schedule] || preferences.report_schedule },
              { label: "PII Masking", value: preferences.pii_masking ? "On" : "Off" },
              { label: "HIPAA", value: preferences.hipaa_mode ? "On" : "Off" },
            ].map((item) => (
              <div key={item.label} className="p-2.5 rounded-lg bg-secondary/30 border border-border/50">
                <span className="text-[10px] text-muted-foreground block">{item.label}</span>
                <span className="text-xs font-medium text-foreground">{item.value}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Not yet configured. Run the setup wizard to get started.</p>
        )}
      </div>

      {showWizard && (
        <OnboardingWizard
          onComplete={async (prefs) => {
            try {
              await savePreferences(prefs);
              setShowWizard(false);
            } catch (err) {
              console.error("Failed to save preferences:", err);
              // Still close the wizard so user isn't stuck
              setShowWizard(false);
            }
          }}
          onSkip={() => setShowWizard(false)}
          isSaving={isSaving}
        />
      )}
    </>
  );
}
