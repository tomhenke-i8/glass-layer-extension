import { useState, useEffect } from "react";
import { Link2, Cloud, CloudOff, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export default function CrossProductBridge() {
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
        Share your Glass AI observations across your product ecosystem.
      </p>

      <div className="flex items-center gap-4 mb-3 text-[10px] text-muted-foreground">
        {sharedCount !== null && <span>{sharedCount} observations bridged</span>}
        {lastSyncTime && <span>Last sync: {formatSyncTime(lastSyncTime)}</span>}
        {!isSynced && <span className="text-amber-400">Click "Sync to Bridge" to share observations</span>}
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
