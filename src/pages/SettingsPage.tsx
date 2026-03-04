import { useState, useEffect } from "react";
import { Settings, Shield, Bell, Palette, Keyboard, Globe, Download, Eye, EyeOff, Lock, Database, Server, Trash2, ClipboardList } from "lucide-react";
import { Link } from "react-router-dom";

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

export default function SettingsPage() {
  const [aiStyle, setAiStyle] = useState<AiStyle>("concise");
  const [privacyTier, setPrivacyTier] = useState<PrivacyTier>("encrypted");
  const [reportTime, setReportTime] = useState("18:00");
  const [hipaaMode, setHipaaMode] = useState(false);
  const [autoMasking, setAutoMasking] = useState(true);
  const [secondBrain, setSecondBrain] = useState(true);
  const [retentionDays, setRetentionDays] = useState(30);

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
          {/* Auto-masking toggle */}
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

          {/* HIPAA mode toggle */}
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

          {/* Second Brain toggle */}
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

          {/* Data retention */}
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
