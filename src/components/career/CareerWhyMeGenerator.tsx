import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FileText, Loader2, Copy, Check } from "lucide-react";
import ReactMarkdown from "react-markdown";
import type { ResumeAnalysis } from "@/types/career";
import CareerArtifactActions from "./CareerArtifactActions";

interface CareerWhyMeGeneratorProps {
  analysis: ResumeAnalysis;
}

const CareerWhyMeGenerator = ({ analysis }: CareerWhyMeGeneratorProps) => {
  const [selectedCompany, setSelectedCompany] = useState("");
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    if (!selectedCompany) return;
    setLoading(true);
    setContent(null);
    try {
      const { data, error } = await supabase.functions.invoke("career-generate-why-me", {
        body: { analysisContext: analysis, targetCompany: selectedCompany },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      setContent(data.content);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 pb-24">
      <div className="rounded-lg border border-border bg-card p-4 flex items-start gap-3">
        <FileText className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
        <div className="space-y-2">
          <p className="text-sm text-foreground font-medium">"Why Me" One-Pager</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Generate a compelling narrative pitch document tailored to a specific company. This isn't a resume — it's a story about why they should hire you.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <span className="text-xs font-medium uppercase tracking-wider text-primary">Select Company</span>
        <div className="flex flex-wrap gap-2">
          {analysis.targetCompanies.sort((a, b) => b.matchScore - a.matchScore).map((c) => (
            <button
              key={c.name}
              onClick={() => setSelectedCompany(c.name)}
              className={`text-xs px-3 py-2 rounded-lg border transition-colors ${
                selectedCompany === c.name
                  ? "border-primary/50 bg-primary/10 text-primary"
                  : "border-border bg-muted/20 text-muted-foreground hover:border-primary/30"
              }`}
            >
              {c.name} · {c.matchScore}%
            </button>
          ))}
        </div>
      </div>

      {selectedCompany && !content && (
        <Button onClick={generate} disabled={loading} className="w-full">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</> : `Generate "Why Me" for ${selectedCompany} →`}
        </Button>
      )}

      {content && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-primary">Generated for {selectedCompany}</span>
            <div className="flex gap-2 flex-wrap">
              <CareerArtifactActions contentId="whyme-content" title={`Why Me — ${selectedCompany}`} textContent={content || undefined} />
              <Button variant="outline" size="sm" onClick={copyToClipboard}>
                {copied ? <><Check className="w-3 h-3" /> Copied</> : <><Copy className="w-3 h-3" /> Copy</>}
              </Button>
              <Button variant="outline" size="sm" onClick={() => { setContent(null); setSelectedCompany(""); }}>
                New Company
              </Button>
            </div>
          </div>
          <div id="whyme-content" className="rounded-lg border border-border bg-card p-6">
            <div className="prose prose-sm max-w-none [&_p]:text-foreground [&_p]:text-sm [&_li]:text-foreground [&_li]:text-sm [&_strong]:text-foreground [&_h1]:text-foreground [&_h1]:text-xl [&_h1]:tracking-tight [&_h2]:text-foreground [&_h2]:text-base [&_h3]:text-foreground">
              <ReactMarkdown>{content}</ReactMarkdown>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CareerWhyMeGenerator;
