import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { marked } from "marked";
import JSZip from "jszip";
import {
  Upload, FileText, Loader2, Linkedin, MessageSquare,
  ArrowRight, ArrowLeft, Globe, ClipboardPaste, Send, Download, FileDown
} from "lucide-react";

/** Extract plain text from a .docx file (ZIP of XML) */
async function extractTextFromDocx(file: File): Promise<string> {
  const zip = await JSZip.loadAsync(file);
  const docXml = zip.file("word/document.xml");
  if (!docXml) throw new Error("Invalid .docx file");
  const xml = await docXml.async("string");
  // Strip XML tags to get plain text, preserve paragraph breaks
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

/** Read text from any supported resume file */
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

type Step = "upload" | "linkedin" | "refine";
type LinkedInMode = "url" | "paste";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const transition = { type: "spring" as const, duration: 0.4, bounce: 0 };

/** Convert markdown resume to clean HTML for export */
function resumeToHtml(md: string): string {
  const cleaned = md.replace(/## Changes Made[\s\S]*$/i, "").trim();
  const html = marked.parse(cleaned, { async: false }) as string;
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Resume</title>
<style>
body{font-family:'Segoe UI',system-ui,sans-serif;max-width:750px;margin:40px auto;padding:0 40px;line-height:1.6;color:#1a1a1a;font-size:11pt}
h1{font-size:18pt;margin-bottom:4px;border-bottom:2px solid #333;padding-bottom:6px}
h2{font-size:13pt;margin-top:18px;margin-bottom:6px;color:#333;border-bottom:1px solid #ccc;padding-bottom:3px}
h3{font-size:11pt;margin-top:12px;margin-bottom:4px}
ul{padding-left:20px;margin:6px 0}li{margin-bottom:3px}
p{margin:6px 0}
a{color:#0066cc}
strong{font-weight:600}
</style></head><body>${html}</body></html>`;
}

export default function CareerResumeUpdater() {
  const [step, setStep] = useState<Step>("upload");
  const [resumeText, setResumeText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploadMode, setUploadMode] = useState<"upload" | "paste">("upload");

  // LinkedIn
  const [linkedInMode, setLinkedInMode] = useState<LinkedInMode>("paste");
  const [linkedInUrl, setLinkedInUrl] = useState("");
  const [linkedInPaste, setLinkedInPaste] = useState("");
  const [linkedInData, setLinkedInData] = useState("");
  const [isScraping, setIsScraping] = useState(false);

  // Refine
  const [updatedResume, setUpdatedResume] = useState("");
  const [changesSection, setChangesSection] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isReading, setIsReading] = useState(false);

  // ── Step 1: Resume upload ──
  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setIsReading(true);

    try {
      const text = await readResumeFile(file);
      if (text.trim().length < 50) {
        toast.error("Could not extract enough text from this file. Try a .docx file or paste your resume text.");
        return;
      }
      setResumeText(text);
    } catch (err) {
      const errorMessage = err instanceof Error
        ? err.message
        : "Could not read this file format. Try pasting your resume text instead.";
      console.error("File read error:", err);
      toast.error(errorMessage);
    } finally {
      setIsReading(false);
      input.value = "";
    }
  }, []);

   const canProceedFromUpload = resumeText.trim().length > 0 && !isReading;

  // ── Step 2: LinkedIn ──
  const handleScrapeLinkedIn = async () => {
    if (!linkedInUrl.trim()) return;
    setIsScraping(true);
    try {
      const { data, error } = await supabase.functions.invoke("firecrawl-scrape", {
        body: { url: linkedInUrl.trim(), options: { formats: ["markdown"], onlyMainContent: true } },
      });
      if (error) throw new Error(error.message);
      const md = data?.data?.markdown || data?.markdown || "";
      if (!md) throw new Error("Could not extract content. LinkedIn often blocks automated access — try pasting your profile content instead.");
      setLinkedInData(md);
      toast.success("LinkedIn profile loaded!");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to fetch LinkedIn";
      toast.error(msg.includes("paste") ? msg : `${msg}. Try pasting your LinkedIn content instead.`);
      setLinkedInMode("paste");
    } finally {
      setIsScraping(false);
    }
  };

  const handleLinkedInPasteConfirm = () => {
    if (linkedInPaste.trim().length > 0) {
      setLinkedInData(linkedInPaste.trim());
      toast.success("LinkedIn content saved!");
    }
  };

  /** Parse response — split resume from changes summary */
  const parseResponse = (text: string) => {
    const changeMatch = text.match(/## Changes Made[\s\S]*$/i);
    const changes = changeMatch ? changeMatch[0] : "";
    const resume = changes ? text.replace(changes, "").trim() : text;
    setUpdatedResume(resume);
    setChangesSection(changes);
  };

  /** Auto-save resume artifact to task_outputs for persistence */
  const autoSaveResume = async (resumeContent: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      await (supabase as any).from("task_outputs").insert({
        user_id: user.id,
        tool_id: "career-resume-updater",
        title: `Updated Resume — ${new Date().toLocaleDateString()}`,
        format: "markdown",
        content: resumeContent.substring(0, 50000),
        metadata: { source: "resume-updater", has_linkedin: !!linkedInData },
      });
    } catch {
      // Silent fail — saving is a bonus, not critical
    }
  };

  const proceedToRefine = async () => {
    setStep("refine");
    setIsProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke("career-update-resume", {
        body: { resumeText, linkedinData: linkedInData || null },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      parseResponse(data.updatedResume);
      setChatMessages([{ role: "assistant", content: data.updatedResume }]);
      // Auto-save to task_outputs for persistence
      autoSaveResume(data.updatedResume);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate draft");
      setStep("linkedin");
    } finally {
      setIsProcessing(false);
    }
  };

  // ── Step 3: Chat refinement ──
  const sendRefinement = async () => {
    if (!chatInput.trim() || isProcessing) return;
    const userMsg: ChatMessage = { role: "user", content: chatInput.trim() };
    const newHistory = [...chatMessages, userMsg];
    setChatMessages(newHistory);
    setChatInput("");
    setIsProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke("career-update-resume", {
        body: {
          resumeText,
          linkedinData: linkedInData || null,
          feedback: chatInput.trim(),
          conversationHistory: newHistory,
        },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      parseResponse(data.updatedResume);
      setChatMessages([...newHistory, { role: "assistant", content: data.updatedResume }]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Refinement failed");
    } finally {
      setIsProcessing(false);
    }
  };

  // ── Export functions ──
  const downloadAsDocx = () => {
    // Generate a .doc file (HTML-based, opens in Word/Google Docs for editing)
    const html = resumeToHtml(updatedResume);
    const blob = new Blob(
      [`\ufeff${html}`],
      { type: "application/msword" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Updated_Resume.doc";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Resume downloaded! Open in Word or Google Docs to edit.");
  };

  const downloadAsPdf = () => {
    const html = resumeToHtml(updatedResume);
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Please allow pop-ups to download as PDF");
      return;
    }
    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 300);
  };

  // ── Steps indicator ──
  const steps = [
    { key: "upload", label: "Resume", icon: <FileText className="w-3.5 h-3.5" /> },
    { key: "linkedin", label: "LinkedIn", icon: <Linkedin className="w-3.5 h-3.5" /> },
    { key: "refine", label: "Refine", icon: <MessageSquare className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="min-h-[60vh]">
      {/* Progress */}
      <div className="flex items-center gap-2 mb-8 justify-center">
        {steps.map((s, i) => (
          <div key={s.key} className="flex items-center gap-2">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              step === s.key ? "bg-primary text-primary-foreground" :
              steps.findIndex(x => x.key === step) > i ? "bg-primary/20 text-primary" :
              "bg-muted text-muted-foreground"
            }`}>
              {s.icon} {s.label}
            </div>
            {i < steps.length - 1 && <ArrowRight className="w-3 h-3 text-muted-foreground" />}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* ── STEP 1: Upload Resume ── */}
        {step === "upload" && (
          <motion.div key="upload" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transition} className="max-w-2xl mx-auto space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">Upload Your Current Resume</h2>
              <p className="text-sm text-muted-foreground">We'll use this as the starting point for your updated draft.</p>
            </div>

            <div className="flex gap-2">
              <button onClick={() => setUploadMode("upload")} className={`text-xs font-medium uppercase tracking-wider px-4 py-2 rounded-lg border transition-colors ${uploadMode === "upload" ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-transparent text-muted-foreground hover:border-muted-foreground/30"}`}>
                Upload File
              </button>
              <button onClick={() => setUploadMode("paste")} className={`text-xs font-medium uppercase tracking-wider px-4 py-2 rounded-lg border transition-colors ${uploadMode === "paste" ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-transparent text-muted-foreground hover:border-muted-foreground/30"}`}>
                Paste Text
              </button>
            </div>

            {uploadMode === "upload" ? (
              <div className="rounded-lg border border-border bg-card">
                <label htmlFor="resume-updater-upload" className="flex flex-col items-center justify-center py-12 cursor-pointer group">
                  {fileName ? (
                    <>
                      <FileText className="w-10 h-10 text-primary mb-3" />
                      <span className="text-sm text-foreground font-medium">{fileName}</span>
                      <span className="text-xs font-medium uppercase tracking-wider mt-2 text-primary">{isReading ? "Reading file..." : "File loaded"}</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-10 h-10 text-muted-foreground mb-3 group-hover:text-primary transition-colors" />
                      <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">Drop resume here or click to browse</span>
                      <span className="text-xs font-medium uppercase tracking-wider mt-2 text-muted-foreground">.txt, .md, or plain text files</span>
                    </>
                  )}
                  <input
                    id="resume-updater-upload"
                    type="file"
                    accept=".txt,.md,.text,.csv,.pdf,.doc,.docx"
                    onClick={(event) => {
                      event.currentTarget.value = "";
                    }}
                    onChange={handleFileChange}
                    className="hidden"
                    disabled={isReading}
                  />
                </label>
              </div>
            ) : (
              <textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your full resume here…"
                className="w-full min-h-[300px] bg-muted/30 border border-border rounded-lg p-4 text-sm text-foreground font-mono placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 resize-none transition-colors"
              />
            )}

            <div className="flex justify-end">
              <Button onClick={() => setStep("linkedin")} disabled={!canProceedFromUpload}>
                Next: LinkedIn <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* ── STEP 2: LinkedIn ── */}
        {step === "linkedin" && (
          <motion.div key="linkedin" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transition} className="max-w-2xl mx-auto space-y-6">
            <button onClick={() => setStep("upload")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back
            </button>

            <div className="space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">Add LinkedIn Data</h2>
              <p className="text-sm text-muted-foreground">Optional — if your LinkedIn is more current, we'll merge newer info into your resume.</p>
            </div>

            <div className="flex gap-2">
              <button onClick={() => setLinkedInMode("paste")} className={`text-xs font-medium uppercase tracking-wider px-4 py-2 rounded-lg border transition-colors ${linkedInMode === "paste" ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-transparent text-muted-foreground hover:border-muted-foreground/30"}`}>
                <ClipboardPaste className="w-3 h-3 inline mr-1" /> Paste Content
              </button>
              <button onClick={() => setLinkedInMode("url")} className={`text-xs font-medium uppercase tracking-wider px-4 py-2 rounded-lg border transition-colors ${linkedInMode === "url" ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-transparent text-muted-foreground hover:border-muted-foreground/30"}`}>
                <Globe className="w-3 h-3 inline mr-1" /> Fetch from URL
              </button>
            </div>

            {linkedInMode === "paste" ? (
              <div className="space-y-3">
                <textarea
                  value={linkedInPaste}
                  onChange={(e) => setLinkedInPaste(e.target.value)}
                  placeholder="Copy your LinkedIn About, Experience, and Skills sections and paste here…"
                  className="w-full min-h-[200px] bg-muted/30 border border-border rounded-lg p-4 text-sm text-foreground font-mono placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 resize-none transition-colors"
                />
                <Button onClick={handleLinkedInPasteConfirm} disabled={!linkedInPaste.trim()} variant="outline" className="w-full">
                  Save LinkedIn Content
                </Button>
                {linkedInData && (
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs text-primary flex items-center gap-2">
                    <Linkedin className="w-4 h-4 flex-shrink-0" /> LinkedIn content saved
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">Note: LinkedIn often blocks automated access. If this doesn't work, switch to "Paste Content" instead.</p>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={linkedInUrl}
                    onChange={(e) => setLinkedInUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/yourname"
                    className="flex-1 h-10 rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <Button onClick={handleScrapeLinkedIn} disabled={!linkedInUrl.trim() || isScraping}>
                    {isScraping ? <Loader2 className="w-4 h-4 animate-spin" /> : "Fetch"}
                  </Button>
                </div>
                {linkedInData && (
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs text-primary flex items-center gap-2">
                    <Linkedin className="w-4 h-4 flex-shrink-0" /> LinkedIn profile loaded successfully
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-between">
              <Button variant="ghost" onClick={proceedToRefine} disabled={isProcessing}>
                Skip LinkedIn
              </Button>
              <Button onClick={proceedToRefine} disabled={isProcessing}>
                {isProcessing ? <><Loader2 className="w-4 h-4 animate-spin mr-1" /> Generating…</> : <>Generate Draft <ArrowRight className="w-4 h-4 ml-1" /></>}
              </Button>
            </div>
          </motion.div>
        )}

        {/* ── STEP 3: Refine & Download ── */}
        {step === "refine" && (
          <motion.div key="refine" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transition} className="max-w-4xl mx-auto space-y-6">
            <button onClick={() => setStep("linkedin")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back
            </button>

            {isProcessing && !updatedResume ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-sm">Generating your updated resume…</span>
                <span className="text-xs text-muted-foreground/60">This may take 15-30 seconds</span>
              </div>
            ) : updatedResume ? (
              <>
                {/* Download buttons — primary action */}
                <div className="rounded-xl border border-border bg-card p-6 space-y-4">
                  <div className="space-y-1">
                    <h2 className="text-2xl font-semibold tracking-tight text-foreground">Your Resume is Ready</h2>
                    <p className="text-sm text-muted-foreground">Download it as an editable document, then customize further in your favorite editor.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={downloadAsDocx}
                      className="flex items-center gap-3 p-4 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 hover:border-primary/30 transition-all group"
                    >
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                        <FileDown className="w-5 h-5 text-primary" />
                      </div>
                      <div className="text-left">
                        <div className="text-sm font-medium text-foreground">Download as Document</div>
                        <div className="text-xs text-muted-foreground">Opens in Word, Google Docs, or Pages</div>
                      </div>
                    </button>

                    <button
                      onClick={downloadAsPdf}
                      className="flex items-center gap-3 p-4 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 hover:border-primary/30 transition-all group"
                    >
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                        <Download className="w-5 h-5 text-primary" />
                      </div>
                      <div className="text-left">
                        <div className="text-sm font-medium text-foreground">Save as PDF</div>
                        <div className="text-xs text-muted-foreground">Print-ready, non-editable format</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Changes summary */}
                {changesSection && (
                  <div className="rounded-lg border border-border bg-muted/10 p-4">
                    <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground block mb-2">What Changed</span>
                    <div
                      className="text-sm text-foreground/80 prose prose-sm dark:prose-invert max-w-none [&_ul]:mt-1 [&_li]:text-xs"
                      dangerouslySetInnerHTML={{ __html: marked.parse(changesSection.replace(/^## Changes Made\s*/i, ""), { async: false }) as string }}
                    />
                  </div>
                )}

                {/* Preview toggle */}
                <details className="rounded-lg border border-border bg-card">
                  <summary className="px-4 py-3 text-sm font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
                    Preview resume content
                  </summary>
                  <div className="px-4 pb-4">
                    <pre className="text-xs text-foreground/70 whitespace-pre-wrap font-mono leading-relaxed max-h-[400px] overflow-y-auto">
                      {updatedResume}
                    </pre>
                  </div>
                </details>

                {/* Chat refinement */}
                <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-3">
                  <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Want changes? Tell me what to adjust</span>
                  <div className="max-h-32 overflow-y-auto space-y-2">
                    {chatMessages.filter(m => m.role === "user").map((m, i) => (
                      <div key={i} className="text-xs bg-primary/10 text-primary rounded-lg px-3 py-2">
                        {m.content}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendRefinement()}
                      placeholder="e.g. 'Make the summary shorter' or 'Add my PMP certification'"
                      className="flex-1 h-10 rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      disabled={isProcessing}
                    />
                    <Button onClick={sendRefinement} disabled={!chatInput.trim() || isProcessing} size="icon">
                      {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              </>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
