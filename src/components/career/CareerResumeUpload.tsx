import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Upload, FileText, Loader2 } from "lucide-react";
import JSZip from "jszip";
import { toast } from "sonner";
import { reportError } from "@/lib/error-telemetry";

interface CareerResumeUploadProps {
  onTextExtracted: (text: string) => void;
  isAnalyzing: boolean;
}

/** Extract plain text from a .docx file */
async function extractTextFromDocx(file: File): Promise<string> {
  const zip = await JSZip.loadAsync(file);
  const docXml = zip.file("word/document.xml");
  if (!docXml) throw new Error("Invalid .docx file");
  const xml = await docXml.async("string");
  return xml
    .replace(/<\/w:p[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Read text from supported resume file formats */
async function readResumeFile(file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (!ext) throw new Error("Unsupported file type. Please upload a .docx or paste text.");

  if (ext === "docx") {
    return extractTextFromDocx(file);
  }

  if (ext === "doc" || ext === "pdf") {
    throw new Error("This file type isn't directly readable here yet. Please upload a .docx or paste your resume text.");
  }

  const text = await file.text();
  if (/\u0000/.test(text.slice(0, 2000))) {
    throw new Error("This file appears to be binary. Please upload a .docx or paste your resume text.");
  }

  return text;
}

const CareerResumeUpload = ({ onTextExtracted, isAnalyzing }: CareerResumeUploadProps) => {
  const [fileName, setFileName] = useState<string | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [mode, setMode] = useState<"upload" | "paste">("upload");
  const [isReading, setIsReading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const input = e.currentTarget;
      const file = e.target.files?.[0];
      if (!file) return;

      setUploadError(null);
      setFileName(file.name);
      setIsReading(true);

      try {
        const text = await readResumeFile(file);
        if (text.trim().length < 50) {
          const errorMessage = "Could not extract enough text from this file. Try a .docx file or paste your resume text.";
          setUploadError(errorMessage);
          toast.error(errorMessage);
          reportError({
            error_type: "file_upload",
            error_message: `File too short after extraction: ${file.name} (${text.length} chars)`,
            component: "CareerResumeUpload",
          });
          setIsReading(false);
          return;
        }
        onTextExtracted(text);
      } catch (err) {
        const errorMessage = err instanceof Error
          ? err.message
          : "Could not read this file format. Try pasting your resume text instead.";

        setUploadError(errorMessage);
        toast.error(errorMessage);

        reportError({
          error_type: "file_upload",
          error_message: `Failed to read ${file.name}: ${err instanceof Error ? err.message : "unknown"}`,
          component: "CareerResumeUpload",
        });
      } finally {
        setIsReading(false);
        input.value = "";
      }
    },
    [onTextExtracted]
  );

  const handlePasteSubmit = () => {
    if (pastedText.trim().length > 0) {
      onTextExtracted(pastedText);
    }
  };

  const busy = isAnalyzing || isReading;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex gap-2">
        <button
          onClick={() => setMode("upload")}
          className={`text-xs font-medium uppercase tracking-wider px-4 py-2 rounded-lg border transition-colors duration-200 ${
            mode === "upload"
              ? "border-primary/50 bg-primary/10 text-primary"
              : "border-border bg-transparent text-muted-foreground hover:border-muted-foreground/30"
          }`}
        >
          Upload File
        </button>
        <button
          onClick={() => setMode("paste")}
          className={`text-xs font-medium uppercase tracking-wider px-4 py-2 rounded-lg border transition-colors duration-200 ${
            mode === "paste"
              ? "border-primary/50 bg-primary/10 text-primary"
              : "border-border bg-transparent text-muted-foreground hover:border-muted-foreground/30"
          }`}
        >
          Paste Text
        </button>
      </div>

      {mode === "upload" ? (
        <div className="space-y-3">
          <div className="rounded-lg border border-border bg-card">
          <label
            htmlFor="career-resume-upload"
            className="flex flex-col items-center justify-center py-12 cursor-pointer group"
          >
            {fileName ? (
              <>
                <FileText className="w-10 h-10 text-primary mb-3" />
                <span className="text-sm text-foreground font-medium">{fileName}</span>
                <span className="text-xs font-medium uppercase tracking-wider mt-2 text-primary">
                  {isReading ? "Reading file…" : "File loaded"}
                </span>
              </>
            ) : (
              <>
                <Upload className="w-10 h-10 text-muted-foreground mb-3 group-hover:text-primary transition-colors" />
                <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                  Drop resume here or click to browse
                </span>
                <span className="text-xs font-medium uppercase tracking-wider mt-2 text-muted-foreground">
                  .docx, .txt, .md, or .pdf (text-based)
                </span>
              </>
            )}
            <input
              id="career-resume-upload"
              type="file"
              accept=".txt,.md,.text,.csv,.pdf,.doc,.docx"
              onClick={(event) => {
                event.currentTarget.value = "";
              }}
              onChange={handleFileChange}
              className="hidden"
              disabled={busy}
            />
          </label>
          </div>

          {uploadError && (
            <p className="text-sm text-destructive">{uploadError}</p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <textarea
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder="Paste your resume content here — work experience, projects, education, skills, anything relevant..."
            className="w-full min-h-[300px] bg-muted/30 border border-border rounded-lg p-4 text-sm text-foreground font-mono placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 resize-none transition-colors duration-200"
            disabled={busy}
          />
          <div className="flex justify-between items-center">
            <span className="font-mono text-xs text-muted-foreground">
              {pastedText.length} characters
            </span>
            <Button
              onClick={handlePasteSubmit}
              disabled={pastedText.trim().length === 0 || busy}
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                "Analyze Resume →"
              )}
            </Button>
          </div>
        </div>
      )}

      {mode === "upload" && fileName && (
        <div className="flex justify-end">
          <Button disabled={busy}>
            {isReading || isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {isReading ? "Reading file..." : "Analyzing..."}
              </>
            ) : (
              "Resume loaded"
            )}
          </Button>
        </div>
      )}
    </div>
  );
};

export default CareerResumeUpload;
