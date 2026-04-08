import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

function getTauriInvoke() {
  return (window as any).__TAURI__?.core?.invoke ?? null;
}

interface FileWatcherToggleProps {
  onNewFile: () => void;
}

export function FileWatcherToggle({ onNewFile }: FileWatcherToggleProps) {
  const [isWatching, setIsWatching] = useState(false);

  useEffect(() => {
    const invoke = getTauriInvoke();
    if (invoke) {
      invoke("glass_mind_is_watching").then(setIsWatching).catch(() => {});
    }
  }, []);

  // Listen for new file events from watcher
  useEffect(() => {
    const tauri = (window as any).__TAURI__;
    if (!tauri?.event?.listen) return;

    let unlisten: (() => void) | null = null;
    tauri.event.listen("glass-mind-new-file", (event: any) => {
      toast.info("New file in inbox", { description: event.payload as string });
      onNewFile();
    }).then((fn: () => void) => { unlisten = fn; });

    return () => { unlisten?.(); };
  }, [onNewFile]);

  const toggle = async () => {
    const invoke = getTauriInvoke();
    if (!invoke) return;

    try {
      if (isWatching) {
        await invoke("glass_mind_stop_watcher");
        setIsWatching(false);
        toast.info("File watcher stopped");
      } else {
        const started = await invoke("glass_mind_start_watcher");
        setIsWatching(started);
        if (started) {
          toast.success("Watching raw/ for new files");
        }
      }
    } catch (e) {
      console.error("Watcher toggle error:", e);
      toast.error("Failed to toggle watcher");
    }
  };

  return (
    <Button
      variant={isWatching ? "default" : "outline"}
      size="sm"
      className="gap-2"
      onClick={toggle}
    >
      {isWatching ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
      {isWatching ? "Watching" : "Watch"}
      {isWatching && (
        <Badge variant="secondary" className="text-[10px] px-1 py-0">
          LIVE
        </Badge>
      )}
    </Button>
  );
}
