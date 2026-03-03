import { useState } from "react";
import { Settings, Shield, Bell, Palette, Keyboard, Globe, Download } from "lucide-react";
import { Link } from "react-router-dom";

export default function SettingsPage() {
  const [aiStyle, setAiStyle] = useState<"concise" | "verbose">("concise");
  const [privacyLevel, setPrivacyLevel] = useState<"strict" | "balanced" | "relaxed">("balanced");
  const [reportTime, setReportTime] = useState("18:00");

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          <span className="text-primary">Settings</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Customize your UniCoach experience</p>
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

      {/* Privacy */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Privacy Level</h3>
        </div>
        <div className="flex gap-3">
          {(["strict", "balanced", "relaxed"] as const).map((level) => (
            <button
              key={level}
              onClick={() => setPrivacyLevel(level)}
              className={`flex-1 py-3 rounded-lg text-sm font-medium capitalize transition-all ${
                privacyLevel === level
                  ? "bg-primary/10 text-primary border border-primary/30"
                  : "bg-secondary/40 text-muted-foreground hover:text-foreground"
              }`}
            >
              {level}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-muted-foreground mt-2">
          {privacyLevel === "strict" && "No data leaves your device. Full anonymization."}
          {privacyLevel === "balanced" && "Anonymized DOM context sent for AI processing. No PII stored."}
          {privacyLevel === "relaxed" && "Full context sharing for best results. Opt-in analytics."}
        </p>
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
          Install UniCoach as a Chrome extension for in-page coaching, highlights, and smart suggestions.
        </p>
        <Link
          to="/download"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Download Extension
        </Link>
      </div>

      {/* Theme & Language placeholders */}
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
