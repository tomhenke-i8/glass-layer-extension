import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Monitor, Wifi, WifiOff, Camera, AppWindow, Keyboard, Settings2, CheckCircle2, AlertCircle } from "lucide-react";
import { isDesktopApp, getPlatformInfo, captureScreen, getActiveWindow } from "@/lib/desktop-bridge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface PlatformInfo {
  platform: string;
  arch: string;
  version: string;
  mode: string;
}

export default function DesktopStatusPanel() {
  const [platformInfo, setPlatformInfo] = useState<PlatformInfo | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [activeWindow, setActiveWindow] = useState<string | null>(null);

  useEffect(() => {
    if (!isDesktopApp()) return;
    getPlatformInfo().then(setPlatformInfo);
  }, []);

  // Don't render at all if not in desktop mode
  if (!isDesktopApp()) return null;

  const handleScreenCapture = async () => {
    setIsCapturing(true);
    try {
      const result = await captureScreen();
      if (result) {
        toast.success("Screen captured for analysis");
      } else {
        toast.info("Screen capture coming in the next update");
      }
    } catch {
      toast.info("Screen capture coming in the next update");
    } finally {
      setIsCapturing(false);
    }
  };

  const handleDetectWindow = async () => {
    try {
      const info = await getActiveWindow();
      if (info) {
        setActiveWindow(info.title);
        toast.success(`Detected: ${info.title}`);
      } else {
        toast.info("Window detection coming in the next update");
      }
    } catch {
      toast.info("Window detection coming in the next update");
    }
  };

  const osLabel = platformInfo?.platform === "windows" ? "Windows" : platformInfo?.platform === "macos" ? "macOS" : platformInfo?.platform || "Desktop";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border bg-card p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
          <Monitor className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-foreground">Desktop Mode</h3>
          <p className="text-xs text-muted-foreground">{osLabel} • v{platformInfo?.version || "0.1.0"}</p>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success/10 border border-success/20">
          <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
          <span className="text-xs font-medium text-success">Connected</span>
        </div>
      </div>

      {/* Capabilities */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Desktop Capabilities</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleScreenCapture}
            disabled={isCapturing}
            className="flex items-center gap-2 p-2.5 rounded-xl border border-border/50 bg-secondary/30 hover:bg-secondary/60 hover:border-primary/20 transition-all text-left"
          >
            <Camera className="w-4 h-4 text-primary shrink-0" />
            <div>
              <p className="text-xs font-medium text-foreground">Screen Capture</p>
              <p className="text-[10px] text-muted-foreground">Vision AI analysis</p>
            </div>
          </button>

          <button
            onClick={handleDetectWindow}
            className="flex items-center gap-2 p-2.5 rounded-xl border border-border/50 bg-secondary/30 hover:bg-secondary/60 hover:border-primary/20 transition-all text-left"
          >
            <AppWindow className="w-4 h-4 text-accent shrink-0" />
            <div>
              <p className="text-xs font-medium text-foreground">Active Window</p>
              <p className="text-[10px] text-muted-foreground">{activeWindow ? activeWindow.slice(0, 20) : "Detect context"}</p>
            </div>
          </button>
        </div>
      </div>

      {/* Shortcuts reminder */}
      <div className="flex items-center gap-2 p-2.5 rounded-xl border border-border/30 bg-secondary/20">
        <Keyboard className="w-4 h-4 text-muted-foreground shrink-0" />
        <p className="text-xs text-muted-foreground">
          <kbd className="px-1.5 py-0.5 rounded bg-secondary border border-border text-[10px] font-mono text-foreground">
            {platformInfo?.platform === "macos" ? "⌘" : "Ctrl"}+G
          </kbd>
          {" "}to toggle Glass AI anywhere
        </p>
      </div>
    </motion.div>
  );
}
