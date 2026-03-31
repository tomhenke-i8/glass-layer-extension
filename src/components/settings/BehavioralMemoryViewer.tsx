import { useState, useEffect } from "react";
import { Brain, Cloud, Search, RefreshCw, FileDown, Trash2, Filter } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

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

export default function BehavioralMemoryViewer() {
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
          if (response?.observations) setObservations(response.observations);
          setLoading(false);
        });
      } else {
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
          id: d.id, type: d.type, value: d.value, label: d.label || "",
          domain: d.domain || "", sourceUrl: d.source_url || "",
          sourceTitle: d.source_title || "", capturedAt: new Date(d.captured_at).getTime(),
          expiresAt: new Date(d.expires_at).getTime(), fieldName: d.field_name, fieldType: d.field_type,
        })));
      }
    } catch { /* silent */ } finally { setLoading(false); }
  };

  const loadCloudStats = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data, error } = await supabase.functions.invoke("sync-memory", { body: { action: "stats" } });
      if (!error && data) setCloudStats(data);
    } catch { /* silent */ }
  };

  useEffect(() => { loadFromIndexedDB(); loadCloudStats(); }, []);

  const triggerSync = async () => {
    setSyncing(true);
    try {
      const chromeObj = (window as any).chrome;
      if (chromeObj?.runtime?.sendMessage) {
        chromeObj.runtime.sendMessage({ type: "TRIGGER_CLOUD_SYNC" }, () => {
          setTimeout(() => { loadFromIndexedDB(); loadCloudStats(); setSyncing(false); }, 2000);
        });
      } else { setSyncing(false); }
    } catch { setSyncing(false); }
  };

  const clearAll = () => {
    try {
      const chromeObj = (window as any).chrome;
      if (chromeObj?.runtime?.sendMessage) {
        chromeObj.runtime.sendMessage({ type: "CLEAR_BEHAVIORAL_MEMORY" }, () => setObservations([]));
      }
    } catch { /* silent */ }
  };

  const deleteEntry = (id: number) => {
    try {
      const chromeObj = (window as any).chrome;
      if (chromeObj?.runtime?.sendMessage) {
        chromeObj.runtime.sendMessage({ type: "DELETE_BEHAVIORAL_ENTRY", id }, () => {
          setObservations(prev => prev.filter(o => o.id !== id));
        });
      }
    } catch { /* silent */ }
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

  const types = Array.from(new Set(observations.map(o => o.type)));
  const domains = Array.from(new Set(observations.map(o => o.domain).filter(Boolean)));

  const filtered = observations.filter(o => {
    if (filterType !== "all" && o.type !== filterType) return false;
    if (filterDomain !== "all" && o.domain !== filterDomain) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return o.value.toLowerCase().includes(q) || o.label.toLowerCase().includes(q) || o.domain.toLowerCase().includes(q);
    }
    return true;
  });

  const typeIcons: Record<string, string> = {
    email: "📧", phone: "📱", name: "👤", company: "🏢", address: "📍",
    formvalue: "📝", vin: "🚗", ein: "🏛️", mrn: "🏥", routing: "🏦", course: "🎓", case_number: "📋",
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
            <RefreshCw className={`w-3 h-3 ${syncing ? "animate-spin" : ""}`} /> Sync
          </button>
          <button onClick={exportData} className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
            <FileDown className="w-3 h-3" /> Export
          </button>
          {observations.length > 0 && (
            <button onClick={clearAll} className="text-[11px] text-destructive hover:text-destructive/80 flex items-center gap-1 transition-colors">
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-2 mb-3">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
          <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search values, labels..."
            className="w-full pl-7 pr-3 py-1.5 rounded-lg bg-secondary/60 border border-border/50 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
        </div>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
          className="px-2 py-1.5 rounded-lg bg-secondary/60 border border-border/50 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
          <option value="all">All types</option>
          {types.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filterDomain} onChange={(e) => setFilterDomain(e.target.value)}
          className="px-2 py-1.5 rounded-lg bg-secondary/60 border border-border/50 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 max-w-[140px]">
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
                <button onClick={() => deleteEntry(obs.id!)} className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive">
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
