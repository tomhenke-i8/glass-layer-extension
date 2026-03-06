import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Monitor, Camera, AppWindow, Keyboard, Activity } from "lucide-react";
import { isDesktopApp, getPlatformInfo, captureScreen, getActiveWindow, type ActiveWindowInfo } from "@/lib/desktop-bridge";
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
  const [activeWindow, setActiveWindow] = useState<ActiveWindowInfo | null>(null);
  const [lastCaptureSize, setLastCaptureSize] = useState<number | null>(null);
  const [windowPollActive, setWindowPollActive] = useState(true);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isDesktop = isDesktopApp();

  useEffect(() => {
    if (!isDesktop) return;
    getPlatformInfo().then(setPlatformInfo);
  }, [isDesktop]);

  // Live active window polling
  useEffect(() => {
    if (!isDesktop || !windowPollActive) {
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }

    const poll = async () => {
      const info = await getActiveWindow();
      if (info) setActiveWindow(info);
    };

    poll();
    pollRef.current = setInterval(poll, 3000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [isDesktop, windowPollActive]);

  if (!isDesktop) return null;

  const handleScreenCapture = async () => {
    setIsCapturing(true);
    try {
      const result = await captureScreen();
      if (result) {
        setLastCaptureSize(result.base64Png.length);
        toast.success(`Screen captured (${(result.base64Png.length / 1024).toFixed(0)} KB)`);
      }
    } catch {
      toast.error("Screen capture failed");
    } finally {
      setIsCapturing(false);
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
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20">
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          <span className="text-xs font-medium text-primary">Connected</span>
        </div>
      </div>

      {/* Live active window */}
      {activeWindow && (
        <div className="flex items-center gap-2 p-2.5 rounded-xl border border-border/50 bg-secondary/30">
          <AppWindow className="w-4 h-4 text-accent shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-foreground truncate">{activeWindow.title}</p>
            <p className="text-[10px] text-muted-foreground truncate">PID {activeWindow.pid}</p>
          </div>
          <button
            onClick={() => setWindowPollActive(!windowPollActive)}
            className={`p-1 rounded transition-colors ${windowPollActive ? "text-primary" : "text-muted-foreground"}`}
            title={windowPollActive ? "Pause tracking" : "Resume tracking"}
          >
            <Activity className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Capabilities */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={handleScreenCapture}
          disabled={isCapturing}
          className="flex items-center gap-2 p-2.5 rounded-xl border border-border/50 bg-secondary/30 hover:bg-secondary/60 hover:border-primary/20 transition-all text-left"
        >
          <Camera className="w-4 h-4 text-primary shrink-0" />
          <div>
            <p className="text-xs font-medium text-foreground">Screen Capture</p>
            <p className="text-[10px] text-muted-foreground">
              {lastCaptureSize ? `${(lastCaptureSize / 1024).toFixed(0)} KB last` : "Vision AI"}
            </p>
          </div>
        </button>

        <button
          onClick={async () => {
            const info = await getActiveWindow();
            if (info) {
              setActiveWindow(info);
              toast.success(`Detected: ${info.title}`);
            }
          }}
          className="flex items-center gap-2 p-2.5 rounded-xl border border-border/50 bg-secondary/30 hover:bg-secondary/60 hover:border-primary/20 transition-all text-left"
        >
          <AppWindow className="w-4 h-4 text-accent shrink-0" />
          <div>
            <p className="text-xs font-medium text-foreground">Active Window</p>
            <p className="text-[10px] text-muted-foreground">
              {activeWindow ? "Live tracking" : "Detect context"}
            </p>
          </div>
        </button>
      </div>

      {/* Shortcuts */}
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
