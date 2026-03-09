import { useState } from "react";
import { Download, FileJson, FileText, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { saveAs } from "file-saver";

function toCSV(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const val = r[h] ?? "";
          const str = typeof val === "object" ? JSON.stringify(val) : String(val);
          return `"${str.replace(/"/g, '""')}"`;
        })
        .join(",")
    ),
  ];
  return lines.join("\n");
}

type ExportFormat = "json" | "csv";

interface ExportOption {
  key: string;
  label: string;
  desc: string;
  table: string;
  columns: string;
}

const EXPORT_OPTIONS: ExportOption[] = [
  {
    key: "sessions",
    label: "Coaching Sessions",
    desc: "All guided task sessions with steps and results",
    table: "coaching_sessions",
    columns: "id,goal,title,url,result,completed_steps,total_steps,duration_seconds,tags,created_at",
  },
  {
    key: "memory",
    label: "Behavioral Memory",
    desc: "Captured values and patterns from your browsing",
    table: "behavioral_memory",
    columns: "id,type,label,value,domain,source_title,source_url,captured_at,expires_at",
  },
  {
    key: "reports",
    label: "Daily Reports",
    desc: "AI-generated daily synthesis and suggestions",
    table: "daily_reports",
    columns: "id,report_date,summary,session_count,suggested_automations,suggested_tools,created_at",
  },
];

export default function DataExportSection() {
  const { user } = useAuth();
  const [loading, setLoading] = useState<string | null>(null);

  const handleExport = async (option: ExportOption, format: ExportFormat) => {
    if (!user) return;
    const key = `${option.key}-${format}`;
    setLoading(key);
    try {
      const { data, error } = await supabase
        .from(option.table as any)
        .select(option.columns)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      const rows = data || [];

      if (format === "json") {
        const blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
        saveAs(blob, `glass-ai-${option.key}-${new Date().toISOString().slice(0, 10)}.json`);
      } else {
        const csv = toCSV(rows as unknown as Record<string, unknown>[]);
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        saveAs(blob, `glass-ai-${option.key}-${new Date().toISOString().slice(0, 10)}.csv`);
      }

      toast.success(`${option.label} exported as ${format.toUpperCase()} (${rows.length} rows)`);
    } catch (err) {
      toast.error(`Export failed: ${err instanceof Error ? err.message : "unknown error"}`);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Download className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Export Your Data</h3>
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        Download a copy of your Glass AI data in JSON or CSV format.
      </p>

      <div className="space-y-3">
        {EXPORT_OPTIONS.map((opt) => (
          <div
            key={opt.key}
            className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border/50"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{opt.label}</p>
              <p className="text-[10px] text-muted-foreground">{opt.desc}</p>
            </div>
            <div className="flex gap-2 shrink-0 ml-4">
              <button
                onClick={() => handleExport(opt, "json")}
                disabled={!!loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/60 text-secondary-foreground text-xs font-medium hover:bg-secondary transition-colors disabled:opacity-50"
                title="Export as JSON"
              >
                {loading === `${opt.key}-json` ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileJson className="w-3.5 h-3.5" />
                )}
                JSON
              </button>
              <button
                onClick={() => handleExport(opt, "csv")}
                disabled={!!loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors disabled:opacity-50"
                title="Export as CSV"
              >
                {loading === `${opt.key}-csv` ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5" />
                )}
                CSV
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
