import { useState, useRef, useEffect } from "react";
import { motion, useDragControls } from "framer-motion";
import {
  Camera, X, GripHorizontal, Send, Trash2, Save,
  Plus, Image as ImageIcon, FileText, Loader2, Minimize2, Maximize2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { ReviewSession, CapturedItem } from "@/hooks/useReviewCapture";

interface QaCapturePanelProps {
  session: ReviewSession;
  isCapturing: boolean;
  isSaving: boolean;
  onAddItem: (note: string, includeScreenshot: boolean) => void;
  onRemoveItem: (index: number) => void;
  onSave: () => void;
  onSaveAndContinue?: () => void;
  onDiscard: () => void;
  onUpdateTitle: (title: string) => void;
  onClose: () => void;
}

export default function QaCapturePanel({
  session,
  isCapturing,
  isSaving,
  onAddItem,
  onRemoveItem,
  onSave,
  onSaveAndContinue,
  onDiscard,
  onUpdateTitle,
  onClose,
}: QaCapturePanelProps) {
  const [note, setNote] = useState("");
  const [includeScreenshot, setIncludeScreenshot] = useState(true);
  const [minimized, setMinimized] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const dragControls = useDragControls();
  const noteRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = () => {
    if (!note.trim() && !includeScreenshot) return;
    onAddItem(note.trim(), includeScreenshot);
    setNote("");
    setTimeout(() => noteRef.current?.focus(), 100);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <motion.div
      id="qa-capture-panel"
      drag
      dragControls={dragControls}
      dragMomentum={false}
      dragElastic={0}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className={cn(
        "fixed z-[9999] rounded-[32px] border border-border/40",
        "bg-card/70 backdrop-blur-xl shadow-2xl shadow-black/30",
        "flex flex-col overflow-hidden",
        minimized ? "w-[280px]" : "w-[380px]"
      )}
      style={{ right: 24, bottom: 24 }}
    >
      {/* Drag handle / header */}
      <div
        onPointerDown={(e) => dragControls.start(e)}
        className="flex items-center gap-2 px-4 py-3 cursor-grab active:cursor-grabbing border-b border-border/30"
      >
        <GripHorizontal className="h-4 w-4 text-muted-foreground/50 shrink-0" />

        {editingTitle ? (
          <Input
            autoFocus
            value={session.title}
            onChange={(e) => onUpdateTitle(e.target.value)}
            onBlur={() => setEditingTitle(false)}
            onKeyDown={(e) => e.key === "Enter" && setEditingTitle(false)}
            className="h-6 text-xs bg-transparent border-none p-0 focus-visible:ring-0"
          />
        ) : (
          <button
            onClick={() => setEditingTitle(true)}
            className="text-xs font-semibold text-foreground truncate hover:text-primary transition-colors"
          >
            {session.title}
          </button>
        )}

        <span className="ml-auto text-[10px] text-muted-foreground/60 tabular-nums flex items-center gap-1">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-warning animate-pulse" />
          Draft · {session.items.length} note{session.items.length !== 1 ? "s" : ""}
        </span>

        <button
          onClick={() => setMinimized(!minimized)}
          className="h-6 w-6 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
        >
          {minimized ? <Maximize2 className="h-3 w-3" /> : <Minimize2 className="h-3 w-3" />}
        </button>
        <button
          onClick={onClose}
          className="h-6 w-6 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
        >
          <X className="h-3 w-3" />
        </button>
      </div>

      {!minimized && (
        <>
          {/* Captured items list */}
          {session.items.length > 0 && (
            <ScrollArea className="max-h-[280px] border-b border-border/30">
              <div className="p-3 space-y-2">
                {session.items.map((item, idx) => (
                  <CapturedItemCard key={idx} item={item} index={idx} onRemove={onRemoveItem} />
                ))}
              </div>
            </ScrollArea>
          )}

          {/* Input area */}
          <div className="p-3 space-y-2">
            <Textarea
              ref={noteRef}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Add your feedback note…"
              className="min-h-[60px] max-h-[120px] resize-none text-sm bg-secondary/30 border-border/30 rounded-xl focus-visible:ring-primary/30"
              rows={2}
            />

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIncludeScreenshot(!includeScreenshot)}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-all",
                  includeScreenshot
                    ? "bg-primary/15 text-primary border border-primary/30"
                    : "bg-secondary/40 text-muted-foreground border border-transparent hover:border-border/40"
                )}
              >
                <Camera className="h-3 w-3" />
                {includeScreenshot ? "📸 Screenshot ON" : "Screenshot off"}
              </button>

              <div className="flex-1" />

              <Button
                size="sm"
                onClick={handleSubmit}
                disabled={!note.trim() && !includeScreenshot || isCapturing}
                className="h-8 gap-1.5 rounded-xl text-xs"
                title="Adds to draft — click Save to persist"
              >
                {isCapturing ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Plus className="h-3 w-3" />
                )}
                Add to Draft
              </Button>
            </div>
          </div>

          {/* Footer actions */}
          {session.items.length > 0 && (
            <div className="flex items-center gap-2 px-3 pb-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={onDiscard}
                className="h-7 text-[11px] text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3 w-3 mr-1" />
                Discard
              </Button>
              <div className="flex-1" />
              <Button
                size="sm"
                variant="outline"
                onClick={onSaveAndContinue || onSave}
                disabled={isSaving}
                className="h-7 text-[11px] gap-1.5 rounded-xl"
                title="Save current notes and continue adding more"
              >
                {isSaving ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Save className="h-3 w-3" />
                )}
                Save & Continue
              </Button>
              <Button
                size="sm"
                onClick={() => { onSave(); }}
                disabled={isSaving}
                className="h-7 text-[11px] gap-1.5 rounded-xl bg-primary hover:bg-primary/90"
                title="Save and close the feedback session"
                data-close-after-save="true"
              >
                {isSaving ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Save className="h-3 w-3" />
                )}
                💾 Save & Finish
              </Button>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}

function CapturedItemCard({
  item,
  index,
  onRemove,
}: {
  item: CapturedItem;
  index: number;
  onRemove: (i: number) => void;
}) {
  const [imgSrc, setImgSrc] = useState<string | null>(null);

  useEffect(() => {
    if (item.screenshotBlob) {
      const url = URL.createObjectURL(item.screenshotBlob);
      setImgSrc(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [item.screenshotBlob]);

  return (
    <div className="group relative rounded-xl bg-secondary/30 border border-border/20 p-2.5 space-y-1.5">
      <div className="flex items-start gap-2">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-[10px] font-bold mt-0.5">
          {index + 1}
        </span>
        <p className="text-xs text-foreground/90 flex-1 leading-relaxed">
          {item.note || <span className="italic text-muted-foreground">Screenshot only</span>}
        </p>
        <button
          onClick={() => onRemove(index)}
          className="opacity-0 group-hover:opacity-100 h-5 w-5 rounded flex items-center justify-center text-muted-foreground hover:text-destructive transition-all"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
      {imgSrc && (
        <img
          src={imgSrc}
          alt={`Screenshot ${index + 1}`}
          className="w-full rounded-lg border border-border/20 max-h-[140px] object-cover object-top"
        />
      )}
      <p className="text-[9px] text-muted-foreground/50 truncate">
        {item.pageTitle}
      </p>
    </div>
  );
}
