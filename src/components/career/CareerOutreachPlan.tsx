import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Search, Loader2, Users, MessageSquare, Clock, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import type { ResumeAnalysis } from "@/types/career";

interface CareerOutreachPlanProps {
  analysis: ResumeAnalysis;
}

interface OutreachResult {
  company: string;
  outreachPlan: {
    targetRoles: string[];
    targetDepartments: string[];
    keyPeople: { roleTitle: string; whyReachOut: string; connectionAngle: string; }[];
    linkedInSearchQueries: string[];
    draftMessage: string;
    warmIntroStrategy: string;
    timingTip: string;
  };
}

const CareerOutreachPlan = ({ analysis }: CareerOutreachPlanProps) => {
  const [results, setResults] = useState<Record<string, OutreachResult>>({});
  const [loading, setLoading] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const searchCompany = async (company: typeof analysis.targetCompanies[0]) => {
    setLoading(company.name);
    try {
      const { data, error } = await supabase.functions.invoke("career-search-contacts", {
        body: {
          companyName: company.name,
          roles: company.roles,
          candidateProfile: {
            thesis: analysis.thesis,
            strengths: analysis.strengths,
            keySignal: company.keySignal,
          },
        },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      if (data?.plan) {
        setResults((prev) => ({ ...prev, [company.name]: data.plan }));
        setExpanded(company.name);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4 flex items-start gap-3 mb-6">
        <Users className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
        <div className="space-y-1">
          <p className="text-sm text-foreground font-medium">Find People to Reach Out To</p>
          <p className="text-xs text-muted-foreground">Click a company below to generate a personalized outreach plan with LinkedIn search queries, draft messages, and connection strategies.</p>
        </div>
      </div>

      {analysis.targetCompanies
        .sort((a, b) => b.matchScore - a.matchScore)
        .map((company) => {
          const result = results[company.name];
          const isExpanded = expanded === company.name;

          return (
            <div key={company.name} className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h3 className="text-base font-semibold tracking-tight text-foreground">{company.name}</h3>
                  <span className="font-mono text-xs font-semibold" style={{
                    color: company.matchScore >= 80 ? "hsl(var(--chart-2))" :
                           company.matchScore >= 60 ? "hsl(var(--chart-4))" :
                           "hsl(var(--muted-foreground))"
                  }}>
                    {company.matchScore}%
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => result ? setExpanded(isExpanded ? null : company.name) : searchCompany(company)}
                  disabled={loading === company.name}
                >
                  {loading === company.name ? (
                    <><Loader2 className="w-3 h-3 animate-spin" /> Searching...</>
                  ) : result ? (
                    isExpanded ? "Collapse" : "View Plan"
                  ) : (
                    <><Search className="w-3 h-3" /> Find People</>
                  )}
                </Button>
              </div>

              {isExpanded && result && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mt-4 space-y-4 border-t border-border pt-4"
                >
                  <div className="space-y-2">
                    <span className="text-xs font-medium uppercase tracking-wider text-primary">Who to Reach</span>
                    <div className="grid gap-2">
                      {result.outreachPlan.keyPeople.map((p, i) => (
                        <div key={i} className="rounded-lg border border-border bg-card/50 p-3 space-y-1">
                          <h4 className="text-sm font-semibold text-foreground">{p.roleTitle}</h4>
                          <p className="text-xs text-muted-foreground">{p.whyReachOut}</p>
                          <p className="text-xs text-primary">Angle: {p.connectionAngle}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-medium uppercase tracking-wider text-primary flex items-center gap-1">LinkedIn Searches</span>
                    <div className="grid gap-2">
                      {result.outreachPlan.linkedInSearchQueries.map((q, i) => (
                        <a
                          key={i}
                          href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(q)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-border bg-card/50 p-3 flex items-center justify-between gap-2 group hover:border-primary/30 transition-colors"
                        >
                          <span className="text-xs font-mono text-foreground">{q}</span>
                          <ExternalLink className="w-3 h-3 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-medium uppercase tracking-wider text-primary flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" /> Draft Outreach Message
                    </span>
                    <div className="rounded-lg border border-border bg-card/50 p-3">
                      <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{result.outreachPlan.draftMessage}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-medium uppercase tracking-wider text-primary">Warm Intro Strategy</span>
                    <p className="text-sm text-muted-foreground leading-relaxed">{result.outreachPlan.warmIntroStrategy}</p>
                  </div>

                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-muted-foreground">{result.outreachPlan.timingTip}</p>
                  </div>
                </motion.div>
              )}
            </div>
          );
        })}
    </div>
  );
};

export default CareerOutreachPlan;
