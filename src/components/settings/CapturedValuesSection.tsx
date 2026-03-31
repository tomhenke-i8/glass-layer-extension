import { useState, useEffect } from "react";
import { ClipboardList, Trash2 } from "lucide-react";

interface CapturedValue {
  value: string;
  type: string;
  label: string;
  sourceUrl: string;
  sourceTitle: string;
  capturedAt: number;
  expiresAt: number;
}

export default function CapturedValuesSection() {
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
    try { (window as any).chrome?.storage?.session?.set?.({ capturedValues: updated }); } catch {}
  };

  const clearAll = () => {
    setValues([]);
    try { (window as any).chrome?.storage?.session?.set?.({ capturedValues: [] }); } catch {}
  };

  const typeIcons: Record<string, string> = { otp: "🔑", reference: "📋", apikey: "🔐", temppass: "🔒", config: "⚙️" };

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
          <button onClick={clearAll} className="text-[11px] text-destructive hover:text-destructive/80 flex items-center gap-1 transition-colors">
            <Trash2 className="w-3 h-3" /> Clear All
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-xs text-muted-foreground">Loading…</p>
      ) : values.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-xs text-muted-foreground">No captured values stored.</p>
          <p className="text-[10px] text-muted-foreground/60 mt-1">
            Glass AI captures OTPs, reference numbers, API keys, and config values as you browse.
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
              <button onClick={() => deleteValue(idx)} className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
