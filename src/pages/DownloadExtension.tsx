import { useState, useEffect } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { motion } from "framer-motion";
import {
  Download, Chrome, FolderOpen, Puzzle, CheckCircle, ArrowLeft,
  RefreshCw, AlertTriangle, Shield, Zap, Globe, ExternalLink, Clock, Sparkles,
  Monitor, Apple, Laptop
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { Badge } from "@/components/ui/badge";

const EXTENSION_CURRENT_VERSION = "0.6.1";
const DESKTOP_VERSION = "0.1.0";
const CHROME_STORE_URL = ""; // Set this once approved — page auto-swaps

// GitHub Releases download links — update repo path if it changes
const GITHUB_REPO = "tomhenke/glass-ai"; // <owner>/<repo>
const GITHUB_RELEASES_BASE = `https://github.com/${GITHUB_REPO}/releases`;
const WINDOWS_MSI_URL = `${GITHUB_RELEASES_BASE}/latest/download/Glass.AI_${DESKTOP_VERSION}_x64-setup.exe`;
const MACOS_DMG_URL = `${GITHUB_RELEASES_BASE}/latest/download/Glass.AI_${DESKTOP_VERSION}_aarch64.dmg`;

const EXTENSION_FILES = [
  "manifest.json",
  "background.js",
  "content.js",
  "popup.html",
  "popup.js",
];

type VersionStatus = "checking" | "up_to_date" | "outdated" | "not_installed" | "unknown";

function useInstalledExtensionVersion() {
  const [installedVersion, setInstalledVersion] = useState<string | null>(null);
  const [status, setStatus] = useState<VersionStatus>("checking");

  useEffect(() => {
    const marker = document.getElementById("glassai-extension-marker");
    if (marker?.dataset?.version) {
      setInstalledVersion(marker.dataset.version);
      setStatus(marker.dataset.version === EXTENSION_CURRENT_VERSION ? "up_to_date" : "outdated");
      return;
    }
    const lastDownloaded = localStorage.getItem("glassai_ext_version");
    if (lastDownloaded) {
      setInstalledVersion(lastDownloaded);
      setStatus(lastDownloaded === EXTENSION_CURRENT_VERSION ? "up_to_date" : "outdated");
    } else {
      setInstalledVersion(null);
      setStatus("not_installed");
    }
  }, []);

  return { installedVersion, status, latestVersion: EXTENSION_CURRENT_VERSION };
}

const DownloadExtension = () => {
  const [downloading, setDownloading] = useState(false);
  usePageTitle("Download Glass AI — Desktop & Extension");
  const [downloaded, setDownloaded] = useState(false);
  const navigate = useNavigate();
  const { installedVersion, status, latestVersion } = useInstalledExtensionVersion();

  const isStoreReady = !!CHROME_STORE_URL;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const zip = new JSZip();
      const replacements: Record<string, string> = {
        "%%SUPABASE_URL%%": import.meta.env.VITE_SUPABASE_URL || "",
        "%%SUPABASE_ANON_KEY%%": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "",
        "%%DASHBOARD_URL%%": window.location.origin,
      };
      const folder = zip.folder(`glass-ai-extension-v${EXTENSION_CURRENT_VERSION}`);
      for (const file of EXTENSION_FILES) {
        const res = await fetch(`/extension/${file}`);
        let text = await res.text();
        for (const [placeholder, value] of Object.entries(replacements)) {
          text = text.split(placeholder).join(value);
        }
        folder!.file(file, text);
      }

      // Include real icons from extension folder
      const iconFiles = [
        "icons/glass-ai-final-32.png",
        "icons/glass-ai-final-48.png",
        "icons/glass-ai-final-128.png",
      ];
      const iconsFolder = folder!.folder("icons");
      for (const iconPath of iconFiles) {
        try {
          const res = await fetch(`/extension/${iconPath}`);
          if (res.ok) {
            const blob = await res.blob();
            const filename = iconPath.split("/").pop()!;
            iconsFolder?.file(filename, blob);
          }
        } catch { /* skip missing icons */ }
      }

      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `glass-ai-extension-v${EXTENSION_CURRENT_VERSION}.zip`);
      localStorage.setItem("glassai_ext_version", EXTENSION_CURRENT_VERSION);
      setDownloaded(true);
    } catch (err) {
      console.error("Download failed:", err);
    } finally {
      setDownloading(false);
    }
  };

  const steps = [
    {
      icon: Download,
      number: "01",
      title: "Download the extension",
      description: "Click the button above — you'll get a .zip file",
      detail: "Your browser may ask where to save it. Any location works.",
      color: "text-primary",
    },
    {
      icon: FolderOpen,
      number: "02",
      title: "Unzip the folder",
      description: "Right-click the .zip → Extract All (Windows) or double-click (Mac)",
      detail: "You'll see a folder named glass-ai-extension-v" + EXTENSION_CURRENT_VERSION,
      color: "text-accent",
    },
    {
      icon: Chrome,
      number: "03",
      title: "Open Chrome Extensions",
      description: "Type chrome://extensions in your address bar and press Enter",
      detail: "This opens Chrome's extension management page.",
      copyable: "chrome://extensions",
      color: "text-primary",
    },
    {
      icon: Puzzle,
      number: "04",
      title: "Enable Developer Mode",
      description: "Find the toggle in the top-right corner and switch it ON",
      detail: "This allows Chrome to load extensions from your computer.",
      color: "text-accent",
    },
    {
      icon: CheckCircle,
      number: "05",
      title: 'Click "Load unpacked"',
      description: "A button appears top-left — click it and select the unzipped folder",
      detail: "Pick the folder itself, not any file inside it. You're done!",
      color: "text-primary",
    },
  ];

  const statusConfig = {
    checking: { color: "text-muted-foreground", bg: "bg-muted/50", icon: RefreshCw, message: "Checking…" },
    up_to_date: { color: "text-primary", bg: "bg-primary/10", icon: CheckCircle, message: "You're up to date!" },
    outdated: { color: "text-amber-500", bg: "bg-amber-500/10", icon: AlertTriangle, message: "Update available — download the latest version below" },
    not_installed: { color: "text-muted-foreground", bg: "bg-muted/50", icon: Download, message: "Not installed yet — follow the steps below" },
    unknown: { color: "text-muted-foreground", bg: "bg-muted/50", icon: Puzzle, message: "Could not detect extension version" },
  };

  const sc = statusConfig[status];
  const StatusIcon = sc.icon;
  const [copiedUrl, setCopiedUrl] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 backdrop-blur-xl bg-background/80">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-2xl">🧭</span>
            <span className="font-bold text-lg text-foreground">Glass AI</span>
          </Link>
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </div>
      </nav>

      <main className="pt-24 pb-20 px-6">
        <div className="max-w-2xl mx-auto">

          {/* Early Access Banner */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-accent/10 p-5"
          >
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                <Sparkles className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-sm font-semibold text-foreground">Early Access</h3>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-primary/20 text-primary border-0">
                    INSIDER
                  </Badge>
                </div>
                {isStoreReady ? (
                  <p className="text-sm text-muted-foreground">
                    Glass AI is now on the Chrome Web Store!
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    We've submitted Glass AI to the Chrome Web Store and it's in review.
                    In the meantime, you're getting <span className="text-foreground font-medium">direct early access</span> — install takes 60 seconds.
                  </p>
                )}
              </div>
            </div>
            {!isStoreReady && (
              <div className="flex items-center gap-1.5 mt-3 ml-8 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                <span>Chrome Web Store approval typically takes 1–7 days. You'll auto-update when it's live.</span>
              </div>
            )}
          </motion.div>

          {/* ─── Desktop App Section ─── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mb-14"
          >
            <div className="text-center mb-6">
              <div className="text-6xl mb-4">💻</div>
              <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">
                Download <span className="text-primary">Glass AI</span> Desktop
              </h1>
              <p className="text-muted-foreground max-w-md mx-auto">
                Native desktop companion — screen capture, clipboard intelligence & system-wide AI overlay
              </p>
              <p className="text-xs text-muted-foreground mt-2">v{DESKTOP_VERSION} · Tauri v2</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg mx-auto">
              {/* Windows */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="rounded-xl border border-border bg-card p-5 text-center"
              >
                <Monitor className="h-8 w-8 text-primary mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-foreground mb-1">Windows</h3>
                <p className="text-xs text-muted-foreground mb-3">Windows 10+ · .msi installer</p>
                {WINDOWS_MSI_URL ? (
                  <Button size="sm" className="w-full gap-2" asChild>
                    <a href={WINDOWS_MSI_URL} download>
                      <Download className="h-4 w-4" />
                      Download for Windows
                    </a>
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" className="w-full gap-2" disabled>
                    <Clock className="h-4 w-4" />
                    Coming Soon
                  </Button>
                )}
              </motion.div>

              {/* macOS */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 }}
                className="rounded-xl border border-border bg-card p-5 text-center"
              >
                <Apple className="h-8 w-8 text-primary mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-foreground mb-1">macOS</h3>
                <p className="text-xs text-muted-foreground mb-3">macOS 10.15+ · .dmg installer</p>
                {MACOS_DMG_URL ? (
                  <Button size="sm" className="w-full gap-2" asChild>
                    <a href={MACOS_DMG_URL} download>
                      <Download className="h-4 w-4" />
                      Download for Mac
                    </a>
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" className="w-full gap-2" disabled>
                    <Clock className="h-4 w-4" />
                    Coming Soon
                  </Button>
                )}
              </motion.div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 mt-5">
              {[
                { icon: Shield, label: "No telemetry" },
                { icon: Zap, label: "System-wide overlay" },
                { icon: Laptop, label: "Screen capture AI" },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary/50 border border-border text-xs text-muted-foreground">
                  <Icon className="h-3 w-3 text-primary" />
                  {label}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Divider */}
          <div className="relative mb-14">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-background px-4 text-sm text-muted-foreground">Browser Extension</span>
            </div>
          </div>

          {/* ─── Extension Section (existing) ─── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-center mb-8"
          >
            <div className="text-6xl mb-4">🧭</div>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">
              Install the <span className="text-primary">Glass AI</span> Extension
            </h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              Your intelligent browser companion — works alongside you on every page
            </p>
          </motion.div>

          {/* Trust Badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
            className="flex flex-wrap justify-center gap-3 mb-8"
          >
            {[
              { icon: Shield, label: "Privacy-first" },
              { icon: Zap, label: "60-second install" },
              { icon: Globe, label: "Works on any site" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary/50 border border-border text-xs text-muted-foreground">
                <Icon className="h-3 w-3 text-primary" />
                {label}
              </div>
            ))}
          </motion.div>

          {/* Version Status */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className={`mb-8 rounded-xl border border-border p-4 ${sc.bg}`}
          >
            <div className="flex items-center gap-3">
              <StatusIcon className={`h-5 w-5 ${sc.color} ${status === "checking" ? "animate-spin" : ""}`} />
              <div className="flex-1">
                <p className={`text-sm font-semibold ${sc.color}`}>{sc.message}</p>
                <div className="flex gap-4 mt-1 text-xs text-muted-foreground">
                  <span>Latest: <strong className="text-foreground">v{latestVersion}</strong></span>
                  {installedVersion && (
                    <span>Downloaded: <strong className={status === "outdated" ? "text-amber-500" : "text-foreground"}>v{installedVersion}</strong></span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="flex flex-col items-center gap-3 mb-14"
          >
            {isStoreReady ? (
              <Button
                size="lg"
                className="px-8 py-6 text-base font-semibold gap-2"
                asChild
              >
                <a href={CHROME_STORE_URL} target="_blank" rel="noopener noreferrer">
                  <Chrome className="w-5 h-5" />
                  Add to Chrome — Free
                  <ExternalLink className="w-4 h-4 ml-1 opacity-50" />
                </a>
              </Button>
            ) : (
              <Button
                size="lg"
                onClick={handleDownload}
                disabled={downloading}
                className="px-8 py-6 text-base font-semibold"
              >
                {downloading ? (
                  <>
                    <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                    Packaging...
                  </>
                ) : downloaded ? (
                  <>
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Downloaded — Download Again
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5 mr-2" />
                    Download Extension (.zip)
                  </>
                )}
              </Button>
            )}
            {!isStoreReady && (
              <p className="text-xs text-muted-foreground">
                v{EXTENSION_CURRENT_VERSION} · Works with Chrome, Edge, Brave & Arc
              </p>
            )}
          </motion.div>

          {/* Install Steps — only show for sideload */}
          {!isStoreReady && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-foreground text-center mb-6">
                How to Install <span className="text-muted-foreground text-base font-normal">(~60 seconds)</span>
              </h2>
              {steps.map((step, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.08 }}
                  className="group relative flex items-start gap-4 rounded-xl border border-border bg-card hover:bg-card/80 p-5 transition-colors"
                >
                  {/* Step number & icon */}
                  <div className="flex-shrink-0 relative">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                      <step.icon className={`w-5 h-5 ${step.color}`} />
                    </div>
                    <span className="absolute -top-1 -right-1 text-[10px] font-bold text-muted-foreground bg-background border border-border rounded-full w-5 h-5 flex items-center justify-center">
                      {step.number}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-foreground mb-0.5">
                      {step.title}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {step.description}
                    </div>
                    <div className="text-xs text-muted-foreground/70 mt-1">
                      {step.detail}
                    </div>
                    {step.copyable && (
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(step.copyable!);
                          setCopiedUrl(true);
                          setTimeout(() => setCopiedUrl(false), 2000);
                        }}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-md bg-secondary/80 text-foreground hover:bg-secondary transition-colors border border-border"
                      >
                        {step.copyable}
                        <span className="text-muted-foreground text-[10px]">
                          {copiedUrl ? "✓ copied" : "click to copy"}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Connector line */}
                  {i < steps.length - 1 && (
                    <div className="absolute left-[2.05rem] top-[4.25rem] w-px h-3 bg-border" />
                  )}
                </motion.div>
              ))}
            </div>
          )}

          {/* FAQ / Reassurance */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-12 rounded-xl border border-border bg-card/50 p-6 space-y-4"
          >
            <h3 className="text-sm font-semibold text-foreground">Common questions</h3>
            {[
              {
                q: "Is this safe to install?",
                a: "Yes. The extension only activates on pages you interact with, stores nothing without consent, and all code is open for inspection in the zip file.",
              },
              {
                q: "What's Developer Mode?",
                a: "It's a Chrome setting that lets you install extensions directly from your computer instead of the Web Store. Many developers and early adopters use it daily.",
              },
              {
                q: "Will I need to reinstall when it hits the Chrome Web Store?",
                a: "No. Once approved, we'll add a one-click migration. You won't lose any data or settings.",
              },
              {
                q: "Which browsers are supported?",
                a: "Any Chromium-based browser: Chrome, Edge, Brave, Arc, Opera, and Vivaldi.",
              },
            ].map(({ q, a }) => (
              <div key={q}>
                <p className="text-sm font-medium text-foreground">{q}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{a}</p>
              </div>
            ))}
          </motion.div>

        </div>
      </main>
    </div>
  );
};

export default DownloadExtension;
