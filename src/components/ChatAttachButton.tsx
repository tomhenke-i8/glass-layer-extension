/**
 * ChatAttachButton — Reusable file-attach button for any chat input.
 *
 * Supports multiple file attachments with preview chips.
 * Parent controls state via onFilesAttach / attachedFiles props.
 * Also supports legacy single-file mode via onFileAttach / attachedFile.
 */
import { useRef } from "react";
import { Paperclip, X } from "lucide-react";

interface ChatAttachButtonProps {
  /** Multi-file mode */
  onFilesAttach?: (files: File[]) => void;
  attachedFiles?: File[];
  /** Legacy single-file mode */
  onFileAttach?: (file: File | null) => void;
  attachedFile?: File | null;
  maxSizeMB?: number;
  className?: string;
}

export default function ChatAttachButton({
  onFilesAttach,
  attachedFiles = [],
  onFileAttach,
  attachedFile,
  maxSizeMB = 10,
  className = "",
}: ChatAttachButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isMulti = !!onFilesAttach;

  // Normalize to array for rendering
  const files: File[] = isMulti ? attachedFiles : attachedFile ? [attachedFile] : [];

  const removeFile = (index: number) => {
    if (isMulti) {
      onFilesAttach?.(files.filter((_, i) => i !== index));
    } else {
      onFileAttach?.(null);
    }
  };

  const handleFiles = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;
    const valid: File[] = [];
    for (let i = 0; i < selectedFiles.length; i++) {
      const f = selectedFiles[i];
      if (f.size > maxSizeMB * 1024 * 1024) {
        alert(`"${f.name}" exceeds ${maxSizeMB}MB limit`);
        continue;
      }
      valid.push(f);
    }
    if (isMulti) {
      onFilesAttach?.([...files, ...valid]);
    } else if (valid[0]) {
      onFileAttach?.(valid[0]);
    }
  };

  return (
    <>
      {/* Chips showing attached files */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mb-2 w-full">
          {files.map((file, i) => (
            <div
              key={`${file.name}-${i}`}
              className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-secondary/60 border border-border/50 text-xs text-muted-foreground"
            >
              <Paperclip className="w-3 h-3 shrink-0" />
              <span className="truncate max-w-[120px]">{file.name}</span>
              <button
                type="button"
                onClick={() => removeFile(i)}
                className="text-muted-foreground hover:text-foreground ml-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Button */}
      <label
        className={`p-2 rounded-lg bg-secondary/60 border border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer transition-colors flex items-center shrink-0 ${className}`}
        title="Attach files"
      >
        <Paperclip className="w-4 h-4" />
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          multiple
          accept="image/*,.pdf,.csv,.json,.txt,.md,.doc,.docx"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
    </>
  );
}
