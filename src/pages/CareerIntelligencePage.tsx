import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { usePageTitle } from "@/hooks/usePageTitle";
import CareerDiscoveryChat from "@/components/career/CareerDiscoveryChat";
import CareerResumeUpload from "@/components/career/CareerResumeUpload";
import CareerAnalysisResults from "@/components/career/CareerAnalysisResults";
import CareerChat from "@/components/career/CareerChat";
import CareerOutreachPlan from "@/components/career/CareerOutreachPlan";
import CareerInterviewPrep from "@/components/career/CareerInterviewPrep";
import CareerWhyMeGenerator from "@/components/career/CareerWhyMeGenerator";
import CareerSkillsRoadmap from "@/components/career/CareerSkillsRoadmap";
import CareerRecruiterFinder from "@/components/career/CareerRecruiterFinder";
import type { ResumeAnalysis } from "@/types/career";
import ContextualNudge from "@/components/ContextualNudge";
import {
  ArrowLeft, FileText, MessageSquare, Users,
  Compass, GraduationCap, FileSignature, Map, Briefcase
} from "lucide-react";

type AppState = "discovery" | "upload" | "results";
type ResultsTab = "report" | "chat" | "roadmap" | "whyme" | "interview" | "outreach" | "recruiters";

const transition = { type: "spring" as const, duration: 0.4, bounce: 0 };

export default function CareerIntelligencePage() {
  usePageTitle("Career Intelligence");
  const { user } = useAuth();

  const [appState, setAppState] = useState<AppState>("discovery");
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [discoveryContext, setDiscoveryContext] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState<ResultsTab>("report");

  const handleDiscoveryComplete = (context: string) => {
    setDiscoveryContext(context);
    setAppState("upload");
  };

  // Auto-save creation to user_creations
  const autoSaveCreation = async (analysisData: ResumeAnalysis) => {
    if (!user) return;
    try {
      const title = analysisData.career_summary
        ? `Career Analysis — ${analysisData.career_summary.slice(0, 60)}`
        : "Career Intelligence Report";
      await supabase.from("user_creations").insert({
        user_id: user.id,
        title,
        creation_type: "career-pack",
        content: { analysis: analysisData, discoveryContext } as any,
        status: "published",
      });
    } catch (err) {
      console.error("Auto-save career creation failed:", err);
    }
  };

  const handleTextExtracted = async (resumeText: string) => {
    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("career-analyze-resume", {
        body: { resumeText, discoveryContext },
      });
      if (error) throw new Error(error.message || "Analysis failed");
      if (data?.error) throw new Error(data.error);
      if (data?.analysis) {
        setAnalysis(data.analysis);
        setAppState("results");
        setActiveTab("report");
        // Auto-save to My Creations
        autoSaveCreation(data.analysis);
      } else {
        throw new Error("No analysis returned");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const tabs: { key: ResultsTab; label: string; icon: React.ReactNode }[] = [
    { key: "report", label: "Report", icon: <FileText className="w-3.5 h-3.5" /> },
    { key: "chat", label: "Chat", icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { key: "roadmap", label: "Roadmap", icon: <Map className="w-3.5 h-3.5" /> },
    { key: "whyme", label: "Why Me", icon: <FileSignature className="w-3.5 h-3.5" /> },
    { key: "interview", label: "Interview", icon: <GraduationCap className="w-3.5 h-3.5" /> },
    { key: "outreach", label: "Find People", icon: <Users className="w-3.5 h-3.5" /> },
    { key: "recruiters", label: "Recruiters", icon: <Briefcase className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="min-h-[80vh]">
      <AnimatePresence mode="wait">
        {appState === "discovery" && (
          <motion.div
            key="discovery"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={transition}
            className="px-2 py-6"
          >
            <div className="max-w-2xl mx-auto">
              <div className="space-y-2 mb-8">
                <span className="text-xs font-medium uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Compass className="w-3 h-3" /> Step 1 — Discovery
                </span>
                <h1 className="text-3xl font-semibold tracking-tight text-foreground">Tell Me About You</h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Before we look at your resume, let's talk about what you're looking for and what makes you unique.
                </p>
              </div>
              <CareerDiscoveryChat onComplete={handleDiscoveryComplete} />
            </div>
          </motion.div>
        )}

        {appState === "upload" && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={transition}
            className="px-2 py-6"
          >
            <div className="max-w-2xl mx-auto">
              <button
                onClick={() => setAppState("discovery")}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
              >
                <ArrowLeft className="w-4 h-4" /> Back to discovery
              </button>
              <div className="space-y-2 mb-8">
                <span className="text-xs font-medium uppercase tracking-wider text-primary">Step 2 — Resume</span>
                <h1 className="text-3xl font-semibold tracking-tight text-foreground">Upload Resume</h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Upload or paste your resume. I'll combine what we discussed with your experience to build a personalized career intelligence report.
                </p>
                {discoveryContext && (
                  <div className="rounded-lg border border-border bg-card p-3 mt-4 flex items-start gap-2">
                    <Compass className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                    <span className="text-xs text-success">Discovery context captured — your goals and background will shape the analysis.</span>
                  </div>
                )}
              </div>
              <CareerResumeUpload onTextExtracted={handleTextExtracted} isAnalyzing={isAnalyzing} />
            </div>
          </motion.div>
        )}

        {appState === "results" && analysis && (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={transition}
            className="px-2 py-6"
          >
            <div className="max-w-4xl mx-auto">
              <ContextualNudge surface="career-results" trigger="post_creation" className="mb-4" />
              <button
                onClick={() => setAppState("upload")}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
              >
                <ArrowLeft className="w-4 h-4" /> Upload different resume
              </button>

              <div className="space-y-2 mb-6">
                <span className="text-xs font-medium uppercase tracking-wider text-primary">Analysis Complete</span>
                <h1 className="text-3xl font-semibold tracking-tight text-foreground">Career Intelligence Report</h1>
              </div>

              {/* Tabs */}
              <div className="overflow-x-auto -mx-2 px-2 mb-8">
                <div className="flex gap-1 border border-border rounded-lg p-1 bg-muted/20 w-fit">
                  {tabs.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all duration-200 whitespace-nowrap ${
                        activeTab === tab.key
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab.icon}
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {activeTab === "report" && <CareerAnalysisResults analysis={analysis} />}
              {activeTab === "chat" && <CareerChat analysis={analysis} />}
              {activeTab === "outreach" && <CareerOutreachPlan analysis={analysis} />}
              {activeTab === "interview" && <CareerInterviewPrep analysis={analysis} />}
              {activeTab === "whyme" && <CareerWhyMeGenerator analysis={analysis} />}
              {activeTab === "roadmap" && <CareerSkillsRoadmap analysis={analysis} />}
              {activeTab === "recruiters" && <CareerRecruiterFinder analysis={analysis} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
