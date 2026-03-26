import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { useGoogleCalendar } from "@/hooks/useGoogleCalendar";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Settings, Shield, Bell, Palette, Keyboard, Globe, Download, Eye, Lock, Server, Layers, RotateCcw, MonitorSmartphone, Heart, Briefcase, Terminal, Building2 } from "lucide-react";
import { usePersona, type Persona } from "@/hooks/usePersona";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SetPasswordSection from "@/components/settings/SetPasswordSection";
import TaskProfileManager from "@/components/settings/TaskProfileManager";
import SemanticSearchPanel from "@/components/settings/SemanticSearchPanel";
import CrossProductBridge from "@/components/settings/CrossProductBridge";
import DataExportSection from "@/components/settings/DataExportSection";
import BehavioralMemoryViewer from "@/components/settings/BehavioralMemoryViewer";
import CapturedValuesSection from "@/components/settings/CapturedValuesSection";
import ConnectorWizards from "@/components/settings/ConnectorWizards";
import EmailConnectionManager from "@/components/settings/EmailConnectionManager";
import EmailAccountManager from "@/components/email/EmailAccountManager";
import { AgentCredentialManager } from "@/components/settings/AgentCredentialManager";
import ClientBrandingManager from "@/components/settings/ClientBrandingManager";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { toast } from "sonner";
import { type GlassVisibility, getGlassVisibility, setGlassVisibility } from "@/components/GlassActiveIndicator";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";

type PrivacyTier = "local" | "encrypted" | "enterprise";
type AiStyle = "concise" | "verbose";

// ===== Experience Tier Override =====
function ExperienceTierControl() {
  const [currentTier, setCurrentTier] = useState<string>("auto");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("profiles").select("experience_tier").eq("user_id", user.id).maybeSingle();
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
              currentTier === t.key ? "border-primary bg-primary/5" : "border-border bg-secondary/20 hover:border-border/80"
            }`}
          >
            <p className={`text-sm font-medium ${currentTier === t.key ? "text-primary" : "text-foreground"}`}>{t.label}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{t.desc}</p>
          </button>
        ))}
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

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 mb-2">
        <MonitorSmartphone className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Glass Visibility</h3>
      </div>
      <p className="text-[11px] text-muted-foreground mb-4">Control where the green active indicator appears.</p>
      <div className="grid grid-cols-2 gap-2">
        {options.map((opt) => (
          <button
            key={opt.key}
            onClick={() => { setCurrent(opt.key); setGlassVisibility(opt.key); }}
            className={`text-left p-3 rounded-lg border transition-all ${
              current === opt.key ? "border-primary bg-primary/5" : "border-border bg-secondary/20 hover:border-border/80"
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="text-base">{opt.icon}</span>
              <span className={`text-xs font-medium ${current === opt.key ? "text-primary" : "text-foreground"}`}>{opt.label}</span>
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
    always_on: "Always Watching", on_demand: "Only When Asked",
    companion: "Companion", copilot: "Co-pilot", autopilot: "Autopilot",
    local: "Local Only", encrypted: "Cloud Sync", enterprise: "Enterprise",
    daily: "Daily", weekly: "Weekly", biweekly: "Every Other Day", none: "None",
  };

  return (
    <>
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Companion Configuration</h3>
          </div>
          <button onClick={() => setShowWizard(true)} className="text-xs text-primary hover:text-primary/80 font-medium transition-colors">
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
            try { await savePreferences(prefs); } catch (err) { console.error("Failed to save:", err); }
            setShowWizard(false);
          }}
          onSkip={() => setShowWizard(false)}
          isSaving={isSaving}
        />
      )}
    </>
  );
}

// ===== Persona Switcher =====
function PersonaSwitcher() {
  const { persona, setPersona, professionalFlavor } = usePersona();

  const personas: { id: Persona; icon: React.ElementType; label: string; desc: string; color: string; activeBorder: string; activeBg: string }[] = [
    { id: "personal", icon: Heart, label: "Personal", desc: "Discovery-first, life-oriented", color: "text-primary", activeBorder: "border-primary", activeBg: "bg-primary/5" },
    { id: "professional", icon: Briefcase, label: "Professional", desc: "Mission control for work", color: "text-accent", activeBorder: "border-accent", activeBg: "bg-accent/5" },
    { id: "openclaw", icon: Terminal, label: "OpenClaw Mode", desc: "Full agent controls, raw config", color: "text-destructive", activeBorder: "border-destructive", activeBg: "bg-destructive/5" },
  ];

  const setFlavor = (flavor: string) => {
    localStorage.setItem("glass-professional-flavor", flavor);
    window.location.reload();
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Palette className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">App Persona</h3>
      </div>
      <p className="text-xs text-muted-foreground mb-3">
        Same engine underneath — this changes how Glass looks and feels.
      </p>
      <div className="space-y-2">
        {personas.map((p) => {
          const Icon = p.icon;
          const active = persona === p.id;
          const borderColor = active ? `${p.activeBorder} ${p.activeBg}` : "border-border bg-secondary/20 hover:border-border/80";
          const radioColor = active ? `${p.activeBorder} bg-primary` : "border-muted-foreground/40";
          return (
            <button
              key={p.id}
              onClick={() => setPersona(p.id)}
              className={`w-full text-left p-3 rounded-lg border transition-all ${borderColor}`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${active ? p.color : "text-muted-foreground"}`} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{p.label}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{p.desc}</p>
                </div>
                <div className={`w-4 h-4 rounded-full border-2 shrink-0 ${radioColor}`}>
                  {active && <div className="w-full h-full flex items-center justify-center text-primary-foreground text-[8px]">✓</div>}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Professional Flavor Toggle */}
      {persona === "professional" && (
        <div className="mt-4 pt-4 border-t border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Industry Preset</p>
          <div className="space-y-1.5">
            {[
              { id: "general", label: "General", desc: "Sales, outreach, pipeline management" },
              { id: "benefits-broker", label: "Benefits Broker", desc: "Plan comparisons, enrollment kits, renewals" },
            ].map((f) => {
              const active = professionalFlavor === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setFlavor(f.id)}
                  className={`w-full text-left p-2.5 rounded-lg border transition-all text-xs ${
                    active ? "border-accent bg-accent/5" : "border-border hover:border-border/80"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full border-2 shrink-0 ${active ? "border-accent bg-accent" : "border-muted-foreground/40"}`} />
                    <div>
                      <p className="font-medium text-foreground">{f.label}</p>
                      <p className="text-muted-foreground text-[10px]">{f.desc}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const { preferences, savePreferences } = useUserPreferences();
  usePageTitle("Settings");
  const [searchParams, setSearchParams] = useSearchParams();
  const { handleCallback: handleCalendarCallback } = useGoogleCalendar();
  const calendarCallbackProcessed = useRef(false);

  // Handle Google Calendar OAuth callback
  useEffect(() => {
    const code = searchParams.get("code");
    const isCalendarCallback = searchParams.get("calendar_callback");
    if (code && isCalendarCallback && !calendarCallbackProcessed.current) {
      calendarCallbackProcessed.current = true;
      handleCalendarCallback(code).then(() => {
        setSearchParams({}, { replace: true });
      });
    }
  }, [searchParams, handleCalendarCallback, setSearchParams]);
  const [aiStyle, setAiStyle] = useState<AiStyle>("concise");
  const [privacyTier, setPrivacyTier] = useState<PrivacyTier>("encrypted");
  const [reportTime, setReportTime] = useState("18:00");
  const [hipaaMode, setHipaaMode] = useState(false);
  const [autoMasking, setAutoMasking] = useState(true);
  const [secondBrain, setSecondBrain] = useState(true);
  const [retentionDays, setRetentionDays] = useState(30);
  const [hydrated, setHydrated] = useState(false);
  const [fontSize, setFontSize] = useState<"small" | "medium" | "large" | "xl">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("glass-font-size") as "small" | "medium" | "large" | "xl") || "medium";
    }
    return "medium";
  });
  const [fontFamily, setFontFamily] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("glass-font-family") || "default";
    }
    return "default";
  });

  // Hydrate from DB preferences
  useEffect(() => {
    if (preferences && !hydrated) {
      setPrivacyTier(preferences.privacy_mode as PrivacyTier);
      setReportTime(preferences.report_time || "18:00");
      setHipaaMode(preferences.hipaa_mode);
      setAutoMasking(preferences.pii_masking);
      if (preferences.ai_coaching_style) setAiStyle(preferences.ai_coaching_style as AiStyle);
      if (preferences.retention_days) setRetentionDays(preferences.retention_days);
      setHydrated(true);
    }
  }, [preferences, hydrated]);

  // Persist privacy-related settings changes to DB
  const persistSetting = (patch: Record<string, unknown>) => {
    savePreferences(patch as any)
      .then(() => toast.success("Setting saved"))
      .catch((err: Error) => {
        console.error("Failed to save setting:", err);
        toast.error("Failed to save setting");
      });
  };

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("font-small", "font-large", "font-xl");
    if (fontSize === "small") root.classList.add("font-small");
    if (fontSize === "large") root.classList.add("font-large");
    if (fontSize === "xl") root.classList.add("font-xl");
    localStorage.setItem("glass-font-size", fontSize);
  }, [fontSize]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("font-system", "font-space-grotesk", "font-inter", "font-georgia", "font-mono", "font-opendyslexic");
    if (fontFamily !== "default") root.classList.add(`font-${fontFamily}`);
    localStorage.setItem("glass-font-family", fontFamily);
  }, [fontFamily]);

  const privacyTiers: { key: PrivacyTier; label: string; icon: React.ElementType; desc: string }[] = [
    { key: "local", label: "Local Only", icon: Lock, desc: "All processing stays on your device." },
    { key: "encrypted", label: "Encrypted Cloud", icon: Server, desc: "Encrypted data synced for cross-device access." },
    { key: "enterprise", label: "Enterprise / HIPAA", icon: Shield, desc: "Full compliance mode with audit trails." },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          <span className="text-primary">Settings</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Customize your Glass AI experience</p>
      </div>

      <Tabs defaultValue={searchParams.get("tab") || "general"} className="w-full">
        <TabsList className="w-full justify-start flex-wrap h-auto gap-1 bg-secondary/30 p-1">
          <TabsTrigger value="general" className="text-xs">General</TabsTrigger>
          <TabsTrigger value="connectors" className="text-xs">Connectors</TabsTrigger>
          <TabsTrigger value="privacy" className="text-xs">Privacy</TabsTrigger>
          <TabsTrigger value="data" className="text-xs">Data & Memory</TabsTrigger>
          <TabsTrigger value="advanced" className="text-xs">Advanced</TabsTrigger>
          <TabsTrigger value="branding" className="text-xs gap-1">
            <Building2 className="h-3 w-3" /> White-Label
          </TabsTrigger>
        </TabsList>

        {/* ===== General Tab ===== */}
        <TabsContent value="general" className="space-y-6 mt-6">
          {/* Persona Switcher */}
          <PersonaSwitcher />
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
                  onClick={() => { setAiStyle(style); persistSetting({ ai_coaching_style: style }); }}
                  className={`flex-1 py-3 rounded-lg text-sm font-medium capitalize transition-all ${
                    aiStyle === style ? "bg-primary/10 text-primary border border-primary/30" : "bg-secondary/40 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          {/* Typography */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Palette className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Typography</h3>
            </div>

            {/* Font Family */}
            <p className="text-xs text-muted-foreground mb-2">Font Family</p>
            <div className="grid grid-cols-2 gap-2 mb-5">
              {([
                { key: "default", label: "Default", preview: "Space Grotesk" },
                { key: "system", label: "System", preview: "System UI" },
                { key: "inter", label: "Inter", preview: "Inter" },
                { key: "georgia", label: "Georgia", preview: "Georgia" },
                { key: "mono", label: "Monospace", preview: "JetBrains Mono" },
                { key: "opendyslexic", label: "Dyslexia-Friendly", preview: "OpenDyslexic" },
              ] as const).map((font) => (
                <button
                  key={font.key}
                  onClick={() => setFontFamily(font.key)}
                  className={`text-left p-3 rounded-lg border transition-all ${
                    fontFamily === font.key ? "border-primary bg-primary/5" : "border-border bg-secondary/20 hover:border-border/80"
                  }`}
                >
                  <p className={`text-xs font-medium ${fontFamily === font.key ? "text-primary" : "text-foreground"}`}>{font.label}</p>
                  <p className="text-[10px] text-muted-foreground">{font.preview}</p>
                </button>
              ))}
            </div>

            {/* Font Size */}
            <p className="text-xs text-muted-foreground mb-2">Font Size</p>
            <div className="flex gap-2">
              {(["small", "medium", "large", "xl"] as const).map((size) => (
                <button
                  key={size}
                  onClick={() => setFontSize(size)}
                  className={`flex-1 py-3 rounded-lg font-medium capitalize transition-all ${
                    fontSize === size ? "bg-primary/10 text-primary border border-primary/30" : "bg-secondary/40 text-muted-foreground hover:text-foreground"
                  }`}
                  style={{ fontSize: size === "small" ? "0.7rem" : size === "xl" ? "1.1rem" : size === "large" ? "0.95rem" : "0.8rem" }}
                >
                  {size === "xl" ? "XL" : size}
                </button>
              ))}
            </div>
          </div>

          <GlassVisibilitySection />

          {/* Welcome Card Reset */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 mb-2">
              <RotateCcw className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Welcome Card</h3>
            </div>
            <p className="text-[11px] text-muted-foreground mb-3">Show the welcome introduction card again.</p>
            <button
              onClick={() => { localStorage.removeItem("glass-welcome-dismissed"); toast.success("Welcome card will appear next time you visit the Dashboard."); }}
              className="px-4 py-2 rounded-lg bg-secondary/60 text-sm text-foreground hover:bg-secondary transition-colors"
            >
              Show Welcome Card Again
            </button>
          </div>

          <ExperienceTierControl />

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

          {/* Theme & Language */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 mb-2">
                <Palette className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Theme</h3>
              </div>
              <p className="text-xs text-muted-foreground">Use the toggle in the nav bar</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 mb-2">
                <Globe className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Language</h3>
              </div>
              <p className="text-xs text-muted-foreground">English</p>
            </div>
          </div>
        </TabsContent>

        {/* ===== Connectors Tab ===== */}
        <TabsContent value="connectors" className="space-y-6 mt-6">
          <EmailAccountManager />
          <AgentCredentialManager />
          <EmailConnectionManager />
          <ConnectorWizards />
        </TabsContent>

        {/* ===== Privacy Tab ===== */}
        <TabsContent value="privacy" className="space-y-6 mt-6">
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
                    onClick={() => { setPrivacyTier(tier.key); persistSetting({ privacy_mode: tier.key }); }}
                    className={`w-full text-left p-4 rounded-lg border transition-all ${
                      privacyTier === tier.key ? "border-primary bg-primary/5" : "border-border bg-secondary/20 hover:border-border/80"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${privacyTier === tier.key ? "bg-primary/20" : "bg-muted"}`}>
                        <Icon className={`w-4 h-4 ${privacyTier === tier.key ? "text-primary" : "text-muted-foreground"}`} />
                      </div>
                      <div className="flex-1">
                        <p className={`text-sm font-medium ${privacyTier === tier.key ? "text-primary" : "text-foreground"}`}>{tier.label}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{tier.desc}</p>
                      </div>
                      <div className={`w-4 h-4 rounded-full border-2 shrink-0 ${privacyTier === tier.key ? "border-primary bg-primary" : "border-muted-foreground/40"}`}>
                        {privacyTier === tier.key && <div className="w-full h-full flex items-center justify-center text-primary-foreground text-[8px]">✓</div>}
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
              {[
                { label: "PII Auto-Masking", desc: "Automatically detect and redact SSNs, emails, phone numbers, credit cards", value: autoMasking, toggle: () => { setAutoMasking(!autoMasking); persistSetting({ pii_masking: !autoMasking }); } },
                { label: "HIPAA Compliance Mode", desc: "Auto-mask PHI, enable audit logging, enforce encryption", value: hipaaMode, toggle: () => { setHipaaMode(!hipaaMode); persistSetting({ hipaa_mode: !hipaaMode }); } },
                { label: "Second Brain (Passive Capture)", desc: "Capture browsing activity for queryable memory and daily synthesis", value: secondBrain, toggle: () => { setSecondBrain(!secondBrain); persistSetting({ monitoring_mode: !secondBrain ? "always_on" : "on_demand" }); } },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-foreground">{item.label}</p>
                    <p className="text-[10px] text-muted-foreground">{item.desc}</p>
                  </div>
                  <button onClick={item.toggle} className={`relative w-11 h-6 rounded-full transition-colors ${item.value ? "bg-primary" : "bg-muted"}`}>
                    <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-card shadow transition-transform ${item.value ? "left-[22px]" : "left-0.5"}`} />
                  </button>
                </div>
              ))}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-foreground">Local Data Retention</p>
                  <span className="text-xs text-muted-foreground">{retentionDays} days</span>
                </div>
                <input type="range" min={7} max={90} value={retentionDays} onChange={(e) => setRetentionDays(Number(e.target.value))} onMouseUp={() => persistSetting({ retention_days: retentionDays } as any)} onTouchEnd={() => persistSetting({ retention_days: retentionDays } as any)} className="w-full accent-primary" />
                <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                  <span>7 days</span>
                  <span>90 days</span>
                </div>
              </div>
            </div>
          </div>

          <SetPasswordSection />
        </TabsContent>

        {/* ===== Data & Memory Tab ===== */}
        <TabsContent value="data" className="space-y-6 mt-6">
          <DataExportSection />
          <SemanticSearchPanel />
          <BehavioralMemoryViewer />
          <CapturedValuesSection />
          <CrossProductBridge />
        </TabsContent>

        {/* ===== Advanced Tab ===== */}
        <TabsContent value="advanced" className="space-y-6 mt-6">
          {/* Daily Report */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Daily Report</h3>
            </div>
            <div className="flex items-center gap-4">
              <label className="text-sm text-muted-foreground">Deliver at:</label>
              <input type="time" value={reportTime} onChange={(e) => { setReportTime(e.target.value); persistSetting({ report_time: e.target.value }); }}
                className="px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
            </div>
          </div>

          <ReconfigureSection />
          <TaskProfileManager />

          {/* Extension Download */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Download className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Chrome Extension</h3>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Install Glass AI as a Chrome extension for in-page coaching and smart suggestions.
            </p>
            <Link to="/download" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors">
              <Download className="w-3.5 h-3.5" /> Download Extension
            </Link>
          </div>
        </TabsContent>

        {/* ===== White-Label / Branding Tab ===== */}
        <TabsContent value="branding" className="space-y-6 mt-6">
          <ClientBrandingManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}
