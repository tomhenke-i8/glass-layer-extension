import { useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useReviewCapture } from "@/hooks/useReviewCapture";
import QaCapturePanel from "./QaCapturePanel";
import { cn } from "@/lib/utils";

/**
 * Floating QA Capture button + panel.
 * Renders a small pill in the bottom-right that expands into the capture panel.
 */


export default function QaCaptureButton() {
  const { user } = useAuth();
  const [panelOpen, setPanelOpen] = useState(false);
  const capture = useReviewCapture();

  if (!user) return null;

  const handleOpen = () => {
    if (!capture.session) {
      capture.startSession();
    }
    setPanelOpen(true);
  };

  const handleClose = () => {
    // If there are items, just minimize — don't lose work
    if (capture.session && capture.session.items.length > 0) {
      setPanelOpen(false);
    } else {
      setPanelOpen(false);
      capture.discardSession();
    }
  };

  const handleSaveAndFinish = async () => {
    await capture.saveSession();
    setPanelOpen(false);
  };

  const handleSaveAndContinue = async () => {
    await capture.saveSession();
    // Immediately start a new session to keep capturing
    capture.startSession();
  };

  const handleDiscard = () => {
    capture.discardSession();
    setPanelOpen(false);
  };

  return (
    <>
      {/* Trigger button — only show when panel is closed */}
      {!panelOpen && (
        <motion.button
          drag
          dragMomentum={false}
          dragElastic={0.1}
          whileDrag={{ scale: 1.08, cursor: "grabbing" }}
          onClick={handleOpen}
          className={cn(
            "fixed z-[9998] bottom-6 right-6",
            "flex items-center gap-2 px-3 py-2 rounded-2xl cursor-grab",
            "bg-card/60 backdrop-blur-xl border border-border/40 shadow-lg shadow-black/20",
            "text-xs font-medium text-muted-foreground hover:text-primary hover:border-primary/30 transition-colors",
            "hover:shadow-primary/10 hover:shadow-xl",
            capture.session && capture.session.items.length > 0 && "border-primary/40 text-primary"
          )}
          title="Start QA Review (drag to move)"
        >
          <ClipboardCheck className="h-4 w-4" />
          <span className="hidden sm:inline">
            {capture.session && capture.session.items.length > 0
              ? `Feedback (${capture.session.items.length})`
              : "Feedback"
            }
          </span>
        </motion.button>
      )}

      {/* Capture panel */}
      <AnimatePresence>
        {panelOpen && capture.session && (
          <QaCapturePanel
            session={capture.session}
            isCapturing={capture.isCapturing}
            isSaving={capture.isSaving}
            onAddItem={capture.addItem}
            onRemoveItem={capture.removeItem}
            onSave={handleSaveAndFinish}
            onSaveAndContinue={handleSaveAndContinue}
            onDiscard={handleDiscard}
            onUpdateTitle={(title) =>
              capture.setSession((prev) => (prev ? { ...prev, title } : prev))
            }
            onClose={handleClose}
          />
        )}
      </AnimatePresence>
    </>
  );
}
