import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Zap, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface QuickThoughtProps {
  onSaved: () => void;
}

function getTauriInvoke() {
  return (window as any).__TAURI__?.core?.invoke ?? null;
}

export function QuickThought({ onSaved }: QuickThoughtProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [thought, setThought] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Listen for Ctrl+Shift+N hotkey event from Tauri
  useEffect(() => {
    const handler = () => {
      setIsOpen(true);
      setTimeout(() => textareaRef.current?.focus(), 100);
    };
    window.addEventListener("glass-mind-quick-thought", handler);
    return () => window.removeEventListener("glass-mind-quick-thought", handler);
  }, []);

  // Also listen for Tauri event
  useEffect(() => {
    const tauri = (window as any).__TAURI__;
    if (!tauri?.event?.listen) return;
    
    let unlisten: (() => void) | null = null;
    tauri.event.listen("glass-mind-quick-thought", () => {
      setIsOpen(true);
      setTimeout(() => textareaRef.current?.focus(), 100);
    }).then((fn: () => void) => { unlisten = fn; });

    return () => { unlisten?.(); };
  }, []);

  const save = async () => {
    if (!thought.trim()) return;
    setIsSaving(true);
    try {
      const invoke = getTauriInvoke();
      if (invoke) {
        const filename = await invoke("glass_mind_save_quick_thought", { thought: thought.trim() });
        toast.success("Quick thought saved", { description: filename });
        setThought("");
        setIsOpen(false);
        onSaved();
      }
    } catch (e) {
      console.error("Save quick thought error:", e);
      toast.error("Failed to save thought");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="gap-2"
        onClick={() => {
          setIsOpen(true);
          setTimeout(() => textareaRef.current?.focus(), 100);
        }}
      >
        <Zap className="h-4 w-4" />
        Quick Thought
        <kbd className="ml-1 text-[10px] bg-muted px-1 rounded">Ctrl+Shift+N</kbd>
      </Button>
    );
  }

  return (
    <Card className="border-primary/30">
      <CardContent className="p-3 space-y-2">
        <Textarea
          ref={textareaRef}
          value={thought}
          onChange={(e) => setThought(e.target.value)}
          placeholder="What's on your mind? (drops to raw/ for processing)"
          rows={3}
          className="resize-none text-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
            if (e.key === "Escape") { setIsOpen(false); setThought(""); }
          }}
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            Ctrl+Enter to save · Esc to cancel
          </span>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setIsOpen(false); setThought(""); }}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={save}
              disabled={isSaving || !thought.trim()}
              className="gap-1"
            >
              {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Save
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
