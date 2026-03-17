/**
 * ChatAttachButton — Reusable file-attach button for any chat input.
 *
 * Renders a paperclip icon button + optional file preview chip.
 * Parent controls state via onFileAttach / attachedFile props.
 */
import { useRef } from "react";
import { Paperclip } from "lucide-react";

interface ChatAttachButtonProps {
  onFileAttach: (file: File | null) => void;
  attachedFile: File | null;
  maxSizeMB?: number;
  className?: string;
}

export default function ChatAttachButton({
  onFileAttach,
  attachedFile,
  maxSizeMB = 10,
  className = "",
}: ChatAttachButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      {/* Chip showing attached file */}
      {attachedFile && (
        <div className="flex items-center gap-2 mb-2 px-2 py-1.5 rounded-lg bg-secondary/60 border border-border/50 text-xs text-muted-foreground w-full">
          <Paperclip className="w-3 h-3 shrink-0" />
          <span className="truncate flex-1">{attachedFile.name}</span>
          <button
            type="button"
            onClick={() => onFileAttach(null)}
            className="text-muted-foreground hover:text-foreground"
          >
            ✕
          </button>
        </div>
      )}

      {/* Button */}
      <label
        className={`p-2 rounded-lg bg-secondary/60 border border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer transition-colors flex items-center shrink-0 ${className}`}
        title="Attach file"
      >
        <Paperclip className="w-4 h-4" />
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept="image/*,.pdf,.csv,.json,.txt,.md,.doc,.docx"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              if (file.size > maxSizeMB * 1024 * 1024) {
                alert(`File must be under ${maxSizeMB}MB`);
                return;
              }
              onFileAttach(file);
            }
            e.target.value = "";
          }}
        />
      </label>
    </>
  );
}
