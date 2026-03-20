import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import ReactMarkdown from "react-markdown";
import {
  Upload, FileText, Loader2, Linkedin, MessageSquare,
  ArrowRight, ArrowLeft, Globe, ClipboardPaste, Send, Copy, Printer
} from "lucide-react";

type Step = "upload" | "linkedin" | "refine";
type LinkedInMode = "url" | "paste";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const transition = { type: "spring" as const, duration: 0.4, bounce: 0 };

export default function CareerResumeUpdater() {
  const [step, setStep] = useState<Step>("upload");
  const [resumeText, setResumeText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploadMode, setUploadMode] = useState<"upload" | "paste">("upload");

  // LinkedIn
  const [linkedInMode, setLinkedInMode] = useState<LinkedInMode>("url");
  const [linkedInUrl, setLinkedInUrl] = useState("");
  const [linkedInPaste, setLinkedInPaste] = useState("");
  const [linkedInData, setLinkedInData] = useState("");
  const [isScraping, setIsScraping] = useState(false);

  // Refine
  const [updatedResume, setUpdatedResume] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  // ── Step 1: Resume upload ──
  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const text = await file.text();
    setResumeText(text);
  }, []);

  const canProceedFromUpload = resumeText.trim().length > 0;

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
      if (!md) throw new Error("Could not extract content from that LinkedIn URL. Try pasting instead.");
      setLinkedInData(md);
      toast.success("LinkedIn profile loaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to scrape LinkedIn");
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

  const proceedToRefine = async () => {
    setStep("refine");
    setIsProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke("career-update-resume", {
        body: { resumeText, linkedinData: linkedInData || null },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      setUpdatedResume(data.updatedResume);
      setChatMessages([{ role: "assistant", content: data.updatedResume }]);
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
      setUpdatedResume(data.updatedResume);
      setChatMessages([...newHistory, { role: "assistant", content: data.updatedResume }]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Refinement failed");
    } finally {
      setIsProcessing(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(updatedResume);
    toast.success("Copied to clipboard!");
  };

  const printResume = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <html><head><title>Updated Resume</title>
      <style>body{font-family:system-ui,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;line-height:1.6;color:#1a1a1a}
      h1{font-size:1.5em}h2{font-size:1.2em;border-bottom:1px solid #ddd;padding-bottom:4px}
      ul{padding-left:20px}li{margin-bottom:4px}</style></head>
      <body>${updatedResume.replace(/^# /gm, '<h1>').replace(/^## /gm, '<h2>').replace(/\n/g, '<br>')}</body></html>
    `);
    printWindow.document.close();
    printWindow.print();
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
                      <span className="text-xs font-medium uppercase tracking-wider mt-2 text-primary">File loaded</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-10 h-10 text-muted-foreground mb-3 group-hover:text-primary transition-colors" />
                      <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">Drop resume here or click to browse</span>
                      <span className="text-xs font-medium uppercase tracking-wider mt-2 text-muted-foreground">.txt, .md, or plain text files</span>
                    </>
                  )}
                  <input id="resume-updater-upload" type="file" accept=".txt,.md,.text,.csv" onChange={handleFileChange} className="hidden" />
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
              <button onClick={() => setLinkedInMode("url")} className={`text-xs font-medium uppercase tracking-wider px-4 py-2 rounded-lg border transition-colors ${linkedInMode === "url" ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-transparent text-muted-foreground hover:border-muted-foreground/30"}`}>
                <Globe className="w-3 h-3 inline mr-1" /> Paste URL
              </button>
              <button onClick={() => setLinkedInMode("paste")} className={`text-xs font-medium uppercase tracking-wider px-4 py-2 rounded-lg border transition-colors ${linkedInMode === "paste" ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-transparent text-muted-foreground hover:border-muted-foreground/30"}`}>
                <ClipboardPaste className="w-3 h-3 inline mr-1" /> Paste Content
              </button>
            </div>

            {linkedInMode === "url" ? (
              <div className="space-y-3">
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
            ) : (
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

        {/* ── STEP 3: Refine ── */}
        {step === "refine" && (
          <motion.div key="refine" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={transition} className="max-w-4xl mx-auto space-y-6">
            <button onClick={() => setStep("linkedin")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back
            </button>

            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">Your Updated Resume Draft</h2>
                <p className="text-sm text-muted-foreground">Review the draft below. Use the chat to request changes.</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={copyToClipboard} disabled={!updatedResume}>
                  <Copy className="w-3.5 h-3.5 mr-1" /> Copy
                </Button>
                <Button variant="outline" size="sm" onClick={printResume} disabled={!updatedResume}>
                  <Printer className="w-3.5 h-3.5 mr-1" /> Print / PDF
                </Button>
              </div>
            </div>

            {isProcessing && !updatedResume ? (
              <div className="flex items-center justify-center py-20 gap-3 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm">Generating your updated resume…</span>
              </div>
            ) : (
              <div className="rounded-lg border border-border bg-card p-6 prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>{updatedResume}</ReactMarkdown>
              </div>
            )}

            {/* Chat refinement */}
            <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-3">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Refine with Chat</span>
              <div className="max-h-40 overflow-y-auto space-y-2">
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
                  placeholder="e.g. 'Make the summary more concise' or 'Add my AWS certification'"
                  className="flex-1 h-10 rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  disabled={isProcessing}
                />
                <Button onClick={sendRefinement} disabled={!chatInput.trim() || isProcessing} size="icon">
                  {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
