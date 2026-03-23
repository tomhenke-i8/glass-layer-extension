import { useState } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { motion } from "framer-motion";
import { Download, Chrome, ArrowLeft, Monitor, Apple, CheckCircle, RefreshCw, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import JSZip from "jszip";
import { saveAs } from "file-saver";

const EXTENSION_VERSION = "9.16";
const DESKTOP_VERSION = "0.1.0";
const CHROME_STORE_URL = "https://chromewebstore.google.com/detail/glass-layer-by-glass-ai/YOUR_EXTENSION_ID";

const GITHUB_REPO = "tomhenke-i8/glassai";
const GITHUB_RELEASES_BASE = `https://github.com/${GITHUB_REPO}/releases`;
const WINDOWS_MSI_URL = `${GITHUB_RELEASES_BASE}/latest/download/Glass.AI_${DESKTOP_VERSION}_x64_en-US.msi`;
const MACOS_DMG_URL = `${GITHUB_RELEASES_BASE}/latest/download/Glass.AI_${DESKTOP_VERSION}_aarch64.dmg`;

const EXTENSION_FILES = ["manifest.json", "background.js", "content.js", "popup.html", "popup.js"];

const DownloadExtension = () => {
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const navigate = useNavigate();
  usePageTitle("Download Glass AI");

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
      // Put files at zip root (no subfolder) so "Load unpacked" finds manifest.json directly
      for (const file of EXTENSION_FILES) {
        const res = await fetch(`/extension/${file}`);
        let text = await res.text();
        for (const [placeholder, value] of Object.entries(replacements)) {
          text = text.split(placeholder).join(value);
        }
        zip.file(file, text);
      }
      const iconFiles = ["icons/glass-ai-final-32.png", "icons/glass-ai-final-48.png", "icons/glass-ai-final-128.png"];
      const iconsFolder = zip.folder("icons");
      for (const iconPath of iconFiles) {
        try {
          const res = await fetch(`/extension/${iconPath}`);
          if (res.ok) {
            const blob = await res.blob();
            iconsFolder?.file(iconPath.split("/").pop()!, blob);
          }
        } catch { /* skip */ }
      }
      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `glass-ai-extension-v${EXTENSION_VERSION}.zip`);
      localStorage.setItem("glassai_ext_version", EXTENSION_VERSION);
      setDownloaded(true);
    } catch (err) {
      console.error("Download failed:", err);
    } finally {
      setDownloading(false);
    }
  };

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
        <div className="max-w-xl mx-auto">

          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-10"
          >
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Get <span className="text-primary">Glass AI</span>
            </h1>
            <p className="text-muted-foreground">Choose your platform below.</p>
          </motion.div>

          {/* ─── Mobile Detection ─── */}
          {/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 p-5 rounded-xl border border-primary/30 bg-primary/5 text-center"
            >
              <Smartphone className="h-8 w-8 text-primary mx-auto mb-3" />
              <h2 className="text-base font-semibold text-foreground mb-2">Use Glass AI on Mobile</h2>
              <p className="text-sm text-muted-foreground mb-4">
                Install Glass AI as an app directly from your browser — no app store needed.
              </p>
              <div className="space-y-2 text-sm text-muted-foreground text-left max-w-xs mx-auto">
                {/iPhone|iPad/i.test(navigator.userAgent) ? (
                  <>
                    <p>1. Tap the <strong className="text-foreground">Share</strong> button (↑) in Safari</p>
                    <p>2. Scroll down and tap <strong className="text-foreground">Add to Home Screen</strong></p>
                    <p>3. Tap <strong className="text-foreground">Add</strong> — done! 🎉</p>
                  </>
                ) : (
                  <>
                    <p>1. Tap the <strong className="text-foreground">⋮ menu</strong> in your browser</p>
                    <p>2. Tap <strong className="text-foreground">Install app</strong> or <strong className="text-foreground">Add to Home Screen</strong></p>
                    <p>3. Confirm — done! 🎉</p>
                  </>
                )}
              </div>
              <a
                href="/"
                className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm"
              >
                Open Glass AI →
              </a>
            </motion.div>
          )}

          {/* ─── Desktop Downloads ─── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mb-10"
          >
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Desktop App</h2>
            <div className="grid grid-cols-2 gap-3">
              <a
                href={WINDOWS_MSI_URL}
                download
                className="flex flex-col items-center gap-2 p-5 rounded-xl border border-border bg-card hover:border-primary/40 transition-colors text-center"
              >
                <Monitor className="h-7 w-7 text-primary" />
                <span className="text-sm font-semibold text-foreground">Windows</span>
                <span className="text-[11px] text-muted-foreground">Windows 10+ · .msi</span>
                <span className="text-xs font-medium text-primary mt-1">Download →</span>
              </a>
              <a
                href={MACOS_DMG_URL}
                download
                className="flex flex-col items-center gap-2 p-5 rounded-xl border border-border bg-card hover:border-primary/40 transition-colors text-center"
              >
                <Apple className="h-7 w-7 text-primary" />
                <span className="text-sm font-semibold text-foreground">macOS</span>
                <span className="text-[11px] text-muted-foreground">macOS 10.15+ · .dmg</span>
                <span className="text-xs font-medium text-primary mt-1">Download →</span>
              </a>
            </div>
            <p className="text-[11px] text-muted-foreground text-center mt-2">v{DESKTOP_VERSION} · Open the installer and follow the prompts. That's it.</p>
          </motion.div>

          {/* Divider */}
          <div className="relative mb-10">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center">
              <span className="bg-background px-4 text-xs text-muted-foreground">or</span>
            </div>
          </div>

          {/* ─── Chrome Extension ─── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-8"
          >
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Chrome Extension</h2>

            {isStoreReady ? (
              <Button size="lg" className="w-full gap-2 py-6 text-base" asChild>
                <a href={CHROME_STORE_URL} target="_blank" rel="noopener noreferrer">
                  <Chrome className="w-5 h-5" />
                  Add to Chrome — Free
                </a>
              </Button>
            ) : (
              <>
                <Button
                  size="lg"
                  onClick={handleDownload}
                  disabled={downloading}
                  className="w-full gap-2 py-6 text-base font-semibold mb-2"
                >
                  {downloading ? (
                    <><RefreshCw className="w-5 h-5 animate-spin" /> Packaging…</>
                  ) : downloaded ? (
                    <><CheckCircle className="w-5 h-5" /> Downloaded — Download Again</>
                  ) : (
                    <><Download className="w-5 h-5" /> Download Extension (.zip)</>
                  )}
                </Button>
                <p className="text-[11px] text-muted-foreground text-center">
                  v{EXTENSION_VERSION} · Works with Chrome, Edge, Brave & Arc
                </p>
              </>
            )}
          </motion.div>

          {/* Install Steps — only for sideload */}
          {!isStoreReady && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="rounded-xl border border-border bg-card p-6"
            >
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-sm font-semibold text-foreground">Install in 5 steps</h3>
                <span className="px-2 py-0.5 rounded-full bg-accent/10 text-accent text-[10px] font-medium">Chrome Web Store submission pending</span>
              </div>
              <p className="text-[11px] text-muted-foreground mb-4">One-click install coming soon. For now, manual setup takes ~2 minutes:</p>
              <ol className="space-y-3 text-sm">
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">1</span>
                  <span className="text-muted-foreground">Click <strong className="text-foreground">Download Extension</strong> above. You'll get a .zip file.</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">2</span>
                  <span className="text-muted-foreground"><strong className="text-foreground">Unzip</strong> the file (right-click → Extract All on Windows, double-click on Mac).</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">3</span>
                  <div className="text-muted-foreground">
                    Go to{" "}
                    <button
                      onClick={() => { navigator.clipboard.writeText("chrome://extensions"); setCopiedUrl(true); setTimeout(() => setCopiedUrl(false), 2000); }}
                      className="inline font-mono text-xs px-1.5 py-0.5 rounded bg-secondary border border-border text-foreground hover:bg-secondary/80 cursor-pointer"
                    >
                      chrome://extensions {copiedUrl ? "✓" : "📋"}
                    </button>{" "}
                    in your browser.
                  </div>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">4</span>
                  <span className="text-muted-foreground">Turn on <strong className="text-foreground">Developer Mode</strong> (toggle in the top-right).</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">5</span>
                  <span className="text-muted-foreground">Click <strong className="text-foreground">Load unpacked</strong> → select the unzipped folder. Done! 🎉</span>
                </li>
              </ol>
            </motion.div>
          )}

        </div>
      </main>
    </div>
  );
};

export default DownloadExtension;
