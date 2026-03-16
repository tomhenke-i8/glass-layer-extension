import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Briefcase, Loader2, ExternalLink, Search, Sparkles, Globe } from "lucide-react";
import type { ResumeAnalysis } from "@/types/career";

interface CareerRecruiterFinderProps {
  analysis: ResumeAnalysis;
}

interface Recruiter {
  name: string;
  firm: string;
  specialization: string;
  whyRelevant: string;
  website: string;
  linkedInSearch: string;
  reachOutTip: string;
}

const CareerRecruiterFinder = ({ analysis }: CareerRecruiterFinderProps) => {
  const [recruiters, setRecruiters] = useState<Recruiter[]>([]);
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<string>("");

  const findRecruiters = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("career-find-recruiters", {
        body: { analysisContext: analysis },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      setRecruiters(data.recruiters || []);
      setSource(data.source || "ai");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  if (recruiters.length === 0) {
    return (
      <div className="space-y-6">
        <div className="rounded-lg border border-border bg-card p-4 flex items-start gap-3">
          <Briefcase className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
          <div className="space-y-2">
            <p className="text-sm text-foreground font-medium">Find Recruiters Who Get You</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              We'll search for recruiters and firms that specialize in placing career changers — people who bridge your background with your target industry. These are recruiters who will see your non-traditional path as an asset, not a gap.
            </p>
          </div>
        </div>
        <Button onClick={findRecruiters} disabled={loading} className="w-full">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Searching for recruiters...</> : "Find My Recruiters →"}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-primary" />
          <span className="text-xs font-medium uppercase tracking-wider text-primary">
            {recruiters.length} Recruiters Found
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1">
            {source === "perplexity" ? <><Globe className="w-3 h-3" /> Live search</> : <><Sparkles className="w-3 h-3" /> AI-generated</>}
          </span>
          <Button variant="outline" size="sm" onClick={findRecruiters} disabled={loading}>
            {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : "Refresh"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4">
        {recruiters.map((recruiter, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-lg border border-border bg-card p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">{recruiter.name}</h3>
                {recruiter.firm && recruiter.firm !== recruiter.name && (
                  <p className="text-xs text-muted-foreground mt-0.5">{recruiter.firm}</p>
                )}
              </div>
              <div className="flex gap-1.5 flex-shrink-0">
                {recruiter.website && (
                  <a
                    href={recruiter.website.startsWith("http") ? recruiter.website : `https://${recruiter.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded border border-border hover:border-primary/30 text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Globe className="w-3 h-3" /> Website
                  </a>
                )}
                {recruiter.linkedInSearch && (
                  <a
                    href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(recruiter.linkedInSearch)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded border border-border hover:border-primary/30 text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Search className="w-3 h-3" /> LinkedIn
                  </a>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Specialization:</span> {recruiter.specialization}
              </p>
              <p className="text-xs text-primary leading-relaxed">{recruiter.whyRelevant}</p>
            </div>

            <div className="rounded-md border border-border bg-muted/10 p-2.5">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground block mb-1">How to Reach Out</span>
              <p className="text-xs text-foreground leading-relaxed">{recruiter.reachOutTip}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default CareerRecruiterFinder;
