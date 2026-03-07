import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Download, Chrome, FolderOpen, Puzzle, CheckCircle, ArrowLeft, RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import JSZip from "jszip";
import { saveAs } from "file-saver";

const EXTENSION_CURRENT_VERSION = "0.5.2";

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
    // Try to detect extension via externally_connectable
    const extensionIds = (window as any).__glassai_extension_id
      ? [(window as any).__glassai_extension_id]
      : [];

    // Also try well-known approach: the extension sets a DOM marker
    const marker = document.getElementById("glassai-extension-marker");
    if (marker?.dataset?.version) {
      setInstalledVersion(marker.dataset.version);
      setStatus(marker.dataset.version === EXTENSION_CURRENT_VERSION ? "up_to_date" : "outdated");
      return;
    }

    // Fallback: check localStorage for last downloaded version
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
  const [downloaded, setDownloaded] = useState(false);
  const navigate = useNavigate();
  const { installedVersion, status, latestVersion } = useInstalledExtensionVersion();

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

      const sizes = [16, 48, 128];
      const iconsFolder = folder!.folder("icons");

      for (const size of sizes) {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");

        if (ctx) {
          const gradient = ctx.createLinearGradient(0, 0, size, size);
          gradient.addColorStop(0, "#38bdf8");
          gradient.addColorStop(1, "#3b82f6");
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = `${size * 0.5}px serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("🧭", size / 2, size / 2);

          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/png")
          );
          if (blob) {
            iconsFolder?.file(`icon${size}.png`, blob);
          }
        }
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
    { icon: Download, title: "Download the extension", description: "Click the button above to download glass-ai-extension.zip" },
    { icon: FolderOpen, title: "Unzip the folder", description: "Extract the zip to a folder on your computer" },
    { icon: Chrome, title: "Open Chrome Extensions", description: "Go to chrome://extensions in your browser" },
    { icon: Puzzle, title: "Enable Developer Mode", description: "Toggle 'Developer mode' in the top-right corner" },
    { icon: CheckCircle, title: "Load the extension", description: 'Click "Load unpacked" and select the unzipped folder' },
  ];

  const statusConfig = {
    checking: { color: "text-muted-foreground", bg: "bg-muted/50", icon: RefreshCw, message: "Checking…" },
    up_to_date: { color: "text-primary", bg: "bg-primary/10", icon: CheckCircle, message: "You're up to date!" },
    outdated: { color: "text-amber-500", bg: "bg-amber-500/10", icon: AlertTriangle, message: "Update available — download the latest version below" },
    not_installed: { color: "text-muted-foreground", bg: "bg-muted/50", icon: Download, message: "No extension downloaded yet" },
    unknown: { color: "text-muted-foreground", bg: "bg-muted/50", icon: Puzzle, message: "Could not detect extension version" },
  };

  const sc = statusConfig[status];
  const StatusIcon = sc.icon;

  return (
    <div className="min-h-screen bg-background">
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
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="text-5xl mb-4">🧭</div>
            <h1 className="text-3xl font-bold text-foreground mb-3">
              Install <span className="text-primary">Glass AI</span> Extension
            </h1>
            <p className="text-muted-foreground">
              Developer preview — load directly into Chrome
            </p>
          </motion.div>

          {/* Version Status Card */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className={`mb-8 rounded-xl border border-border p-4 ${sc.bg}`}
          >
            <div className="flex items-center gap-3">
              <StatusIcon className={`h-5 w-5 ${sc.color} ${status === "checking" ? "animate-spin" : ""}`} />
              <div className="flex-1">
                <p className={`text-sm font-semibold ${sc.color}`}>{sc.message}</p>
                <div className="flex gap-4 mt-1 text-xs text-muted-foreground">
                  <span>Latest: <strong className="text-foreground">v{latestVersion}</strong></span>
                  {installedVersion && (
                    <span>Last downloaded: <strong className={status === "outdated" ? "text-amber-500" : "text-foreground"}>v{installedVersion}</strong></span>
                  )}
                </div>
              </div>
            </div>
            {status === "outdated" && (
              <p className="text-xs text-muted-foreground mt-2">
                After downloading, replace your existing unpacked folder and click <strong>"Reload"</strong> on chrome://extensions.
              </p>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex justify-center mb-14"
          >
            <Button
              size="lg"
              onClick={handleDownload}
              disabled={downloading}
              className="px-8 py-6 text-base font-semibold"
            >
              {downloading ? (
                "Packaging..."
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
          </motion.div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground text-center mb-6">
              Installation Steps
            </h2>
            {steps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.08 }}
                className="flex items-start gap-4 rounded-xl border border-border bg-card p-4"
              >
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  <step.icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-foreground">
                    {i + 1}. {step.title}
                  </div>
                  <div className="text-sm text-muted-foreground mt-0.5">
                    {step.description}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/">
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                Back to Home
              </Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DownloadExtension;
