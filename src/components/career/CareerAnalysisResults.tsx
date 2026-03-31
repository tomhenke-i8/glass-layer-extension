import { motion } from "framer-motion";
import type { ResumeAnalysis } from "@/types/career";
import CareerArtifactActions from "./CareerArtifactActions";
import { DollarSign } from "lucide-react";

interface CareerAnalysisResultsProps {
  analysis: ResumeAnalysis;
}

const transition = { type: "spring" as const, duration: 0.4, bounce: 0 };

const signalColors = {
  high: "text-success border-success/30 bg-success/5",
  medium: "text-warning border-warning/30 bg-warning/5",
  low: "text-destructive border-destructive/30 bg-destructive/5",
};

const formatSalary = (amount: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);

const CareerAnalysisResults = ({ analysis }: CareerAnalysisResultsProps) => {
  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-24">
      <div className="flex justify-end">
        <CareerArtifactActions contentId="career-report-content" title="Career Intelligence Report" />
      </div>
      <div id="career-report-content">
      {/* Technical Thesis */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={transition}
        className="rounded-lg border border-border bg-card p-6"
      >
        <span className="text-xs font-medium uppercase tracking-wider text-primary">Technical Thesis</span>
        <p className="text-xl font-semibold tracking-tight text-foreground mt-3 leading-snug">
          "{analysis.thesis}"
        </p>
      </motion.div>

      {/* Market Value Range */}
      {analysis.marketValueRange && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transition, delay: 0.05 }}
          className="rounded-lg border border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5 p-6"
        >
          <div className="flex items-center gap-2 mb-3">
            <DollarSign className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium uppercase tracking-wider text-primary">Your Market Value</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-foreground">
              {formatSalary(analysis.marketValueRange.low, analysis.marketValueRange.currency)}
            </span>
            <span className="text-lg text-muted-foreground">–</span>
            <span className="text-3xl font-bold tracking-tight text-foreground">
              {formatSalary(analysis.marketValueRange.high, analysis.marketValueRange.currency)}
            </span>
            <span className="text-xs text-muted-foreground ml-1">/ year</span>
          </div>
          <p className="text-xs text-muted-foreground mt-2">{analysis.marketValueRange.basis}</p>
        </motion.div>
      )}

      {/* Strengths */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...transition, delay: 0.1 }}
      >
        <h2 className="text-2xl font-semibold tracking-tight text-foreground mb-4">
          Why Companies Want You
        </h2>
        <div className="grid gap-4">
          {analysis.strengths.map((s, i) => (
            <div key={i} className="rounded-lg border border-border bg-card/50 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <h3 className="text-sm font-semibold text-foreground">{s.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{s.description}</p>
                </div>
                <div className="flex flex-wrap gap-1 flex-shrink-0">
                  {s.relevantTo.map((company) => (
                    <span key={company} className="text-xs font-medium uppercase tracking-wider px-2 py-0.5 rounded-sm border border-primary/20 bg-primary/5 text-primary">
                      {company}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Artifacts */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...transition, delay: 0.2 }}
      >
        <h2 className="text-2xl font-semibold tracking-tight text-foreground mb-4">
          Resume → AI-Native Translation
        </h2>
        <div className="grid gap-3">
          {analysis.artifacts.map((a, i) => (
            <div key={i} className="rounded-lg border border-border bg-card/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{a.category}</span>
                <span className={`text-xs font-medium uppercase tracking-wider px-2 py-0.5 rounded-sm border ${signalColors[a.signalLevel]}`}>
                  {a.signalLevel === "high" ? "Strong Signal" : a.signalLevel === "medium" ? "Good Signal" : "Needs Work"}
                </span>
              </div>
              <div className="text-xs text-muted-foreground/50 line-through font-mono">{a.raw}</div>
              <div className="text-sm text-foreground leading-relaxed">{a.translated}</div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Gaps */}
      {analysis.gaps.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transition, delay: 0.3 }}
        >
          <h2 className="text-2xl font-semibold tracking-tight text-foreground mb-4">
            Gap Analysis
          </h2>
          <div className="grid gap-3">
            {analysis.gaps.map((g, i) => (
              <div key={i} className="rounded-lg border border-border bg-card/50 p-4 flex items-start gap-4">
                <span className={`text-xs font-medium uppercase tracking-wider px-2 py-0.5 rounded-sm border flex-shrink-0 mt-0.5 ${
                  g.importance === "high" ? signalColors.low : "text-warning border-warning/30 bg-warning/5"
                }`}>
                  {g.importance}
                </span>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-foreground">{g.skill}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{g.suggestion}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Target Companies */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...transition, delay: 0.4 }}
      >
        <h2 className="text-2xl font-semibold tracking-tight text-foreground mb-4">
          Target Companies
        </h2>
        <div className="grid gap-4">
          {analysis.targetCompanies
            .sort((a, b) => b.matchScore - a.matchScore)
            .map((c, i) => (
              <div key={i} className="rounded-lg border border-border bg-card p-5 group">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-semibold tracking-tight text-foreground">{c.name}</h3>
                      <div className="font-mono text-xs font-semibold" style={{
                        color: c.matchScore >= 80 ? "hsl(var(--chart-2))" :
                               c.matchScore >= 60 ? "hsl(var(--chart-4))" :
                               "hsl(var(--muted-foreground))"
                      }}>
                        {c.matchScore}% match
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{c.why}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-xs font-medium uppercase tracking-wider flex-shrink-0 text-muted-foreground">Key Signal:</span>
                      <span className="text-xs text-primary">{c.keySignal}</span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {c.roles.map((role) => (
                        <span key={role} className="text-xs font-medium uppercase tracking-wider px-2 py-1 rounded-sm border border-border bg-muted/30 text-foreground">
                          {role}
                        </span>
                      ))}
                    </div>
                    {c.salaryRange && (
                      <div className="flex items-center gap-2 pt-2">
                        <DollarSign className="w-3.5 h-3.5 text-muted-foreground" />
                        <span className="text-sm font-medium text-foreground">
                          {formatSalary(c.salaryRange.low, c.salaryRange.currency)} – {formatSalary(c.salaryRange.high, c.salaryRange.currency)}
                        </span>
                        <span className="text-xs text-muted-foreground">estimated base</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
        </div>
      </motion.div>

      {/* Outreach Tip */}
      {analysis.outreachTip && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...transition, delay: 0.5 }}
          className="rounded-lg border border-primary/20 bg-card p-6"
        >
          <span className="text-xs font-medium uppercase tracking-wider text-primary">Outreach Strategy</span>
          <p className="text-sm text-foreground leading-relaxed mt-3">{analysis.outreachTip}</p>
        </motion.div>
      )}
      </div>
    </div>
  );
};

export default CareerAnalysisResults;
