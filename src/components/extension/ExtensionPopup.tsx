/* eslint-disable @typescript-eslint/no-explicit-any */
declare const chrome: any;

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, BarChart3, Settings, ChevronRight } from "lucide-react";
import GoalInput from "./GoalInput";
import GuidancePanel from "./GuidancePanel";
import QuickActions from "./QuickActions";

type ExtensionState = {
  status: string;
  currentGoal: string;
  currentPlan: any;
  currentStepIndex: number;
  errorMessage?: string;
};

type Tab = "coach" | "report" | "settings";

const ExtensionPopup = () => {
  const [activeTab, setActiveTab] = useState<Tab>("coach");
  const [extensionState, setExtensionState] = useState<ExtensionState>({
    status: "idle",
    currentGoal: "",
    currentPlan: null,
    currentStepIndex: 0,
  });
  const [report, setReport] = useState<string | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  // Check if running as extension
  const isExtension = typeof chrome !== "undefined" && (chrome as any)?.runtime?.id;

  useEffect(() => {
    if (!isExtension) return;

    (chrome as any).runtime.sendMessage({ type: "GET_STATE" }, (response: any) => {
      if (response?.state) setExtensionState(response.state);
    });

    const listener = (message: any) => {
      if (message.type === "STATE_UPDATE") {
        setExtensionState(message.state);
      }
      if (message.type === "REPORT_READY") {
        setReport(message.report);
        setReportLoading(false);
      }
      if (message.type === "REPORT_ERROR") {
        setReport("Error generating report: " + message.error);
        setReportLoading(false);
      }
    };
    (chrome as any).runtime.onMessage.addListener(listener);
    return () => (chrome as any).runtime.onMessage.removeListener(listener);
  }, [isExtension]);

  const handleGoalSubmit = (goal: string) => {
    if (isExtension) {
      (chrome as any).runtime.sendMessage({ type: "START_GUIDANCE", goal });
    } else {
      setExtensionState({
        status: "guiding",
        currentGoal: goal,
        currentStepIndex: 0,
        currentPlan: {
          goal,
          steps: [
            { stepNumber: 1, instruction: `Navigate to the target page for: "${goal}"`, targetSelector: "", actionType: "click", expectedOutcome: "Page loads", confidence: 90 },
            { stepNumber: 2, instruction: "Locate the relevant button or link", targetSelector: "", actionType: "click", expectedOutcome: "Element found", confidence: 85 },
            { stepNumber: 3, instruction: "Complete the action", targetSelector: "", actionType: "click", expectedOutcome: "Action completed", confidence: 80 },
          ],
          notes: "This is a demo preview. Install as Chrome extension for real guidance.",
        },
      });
    }
  };

  const handleGenerateReport = () => {
    setReportLoading(true);
    if (isExtension) {
      (chrome as any).runtime.sendMessage({ type: "GENERATE_REPORT" });
    } else {
      setTimeout(() => {
        setReport(
          "## 📊 Today's Summary\n\n- **Sessions:** 8 completed\n- **Success Rate:** 87%\n- **Time Coached:** 34 min\n\n## 💰 Money-Saving Finds\n\n- You shopped on 3 sites without checking for coupons — **Honey** or **Capital One Shopping** could've saved ~$18\n- Your Netflix + Hulu + Disney+ = $42/mo. **Trim** can find bundles saving $15/mo\n\n## ⏱️ Time Shortcuts\n\n- You compared prices across 6 tabs — **Google Shopping** does this in one search\n- **1Password** would save ~12 min/day on login forms\n\n## 🧠 Smarter Solutions\n\n- You searched 7 pages for product reviews — **Perplexity AI** synthesizes reviews instantly\n- For your tax question, **TurboTax Live** has free expert chat\n\n## 💡 Glass AI Tips\n\nTry voice input for hands-free coaching! Say \"find me a better deal\" on any product page."
        );
        setReportLoading(false);
      }, 1500);
    }
  };

  const sendAction = (type: string) => {
    if (isExtension) {
      (chrome as any).runtime.sendMessage({ type });
    } else {
      if (type === "STOP_GUIDANCE") {
        setExtensionState({ status: "idle", currentGoal: "", currentPlan: null, currentStepIndex: 0 });
      }
      if (type === "SKIP_STEP") {
        setExtensionState((s) => ({
          ...s,
          currentStepIndex: s.currentStepIndex + 1,
          status: s.currentStepIndex + 1 >= (s.currentPlan?.steps?.length || 0) ? "complete" : "guiding",
        }));
      }
    }
  };

  return (
    <div className="w-full max-w-[380px] mx-auto min-h-[500px] max-h-[600px] bg-background flex flex-col overflow-hidden rounded-xl border border-border">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          <span className="font-bold text-sm text-foreground">Glass AI</span>
        </div>
        <div className="flex gap-1">
          {[
            { key: "coach" as Tab, icon: Sparkles, label: "Companion" },
            { key: "report" as Tab, icon: BarChart3, label: "Report" },
            { key: "settings" as Tab, icon: Settings, label: "Settings" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`p-1.5 rounded-md transition-colors ${
                activeTab === tab.key
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
              title={tab.label}
            >
              <tab.icon className="w-4 h-4" />
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence mode="wait">
          {activeTab === "coach" && (
            <motion.div
              key="coach"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="space-y-4"
            >
              <GoalInput
                onSubmit={handleGoalSubmit}
                isLoading={extensionState.status === "planning" || extensionState.status === "reassessing"}
              />

              {extensionState.status === "planning" && (
                <div className="text-center py-8">
                  <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto mb-3" />
                  <p className="text-xs text-muted-foreground">Analyzing page & creating guidance plan...</p>
                </div>
              )}

              {extensionState.status === "complete" && (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center py-6 space-y-2"
                >
                  <div className="text-3xl">🎉</div>
                  <h3 className="font-semibold text-foreground">Goal Complete!</h3>
                  <p className="text-xs text-muted-foreground">"{extensionState.currentGoal}"</p>
                  <div className="flex gap-2 justify-center pt-2">
                    <button
                      onClick={() => sendAction("STOP_GUIDANCE")}
                      className="px-4 py-2 rounded-lg text-xs bg-primary text-primary-foreground font-medium"
                    >
                      New Goal
                    </button>
                  </div>
                </motion.div>
              )}

              {extensionState.status === "error" && (
                <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30">
                  <p className="text-xs text-destructive">{extensionState.errorMessage || "Something went wrong. Please try again."}</p>
                  <button
                    onClick={() => sendAction("STOP_GUIDANCE")}
                    className="mt-2 px-3 py-1 rounded text-xs bg-secondary text-secondary-foreground"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {extensionState.currentPlan &&
                ["guiding", "waiting_for_user", "idle"].includes(extensionState.status) &&
                (extensionState.status as string) !== "complete" && (
                  <GuidancePanel
                    plan={extensionState.currentPlan}
                    currentStepIndex={extensionState.currentStepIndex}
                    status={extensionState.status}
                    onSkip={() => sendAction("SKIP_STEP")}
                    onStop={() => sendAction("STOP_GUIDANCE")}
                    onPause={() => sendAction("PAUSE_GUIDANCE")}
                    onResume={() => sendAction("RESUME_GUIDANCE")}
                  />
                )}

              {extensionState.status === "idle" && !extensionState.currentPlan && (
                <QuickActions onSelect={handleGoalSubmit} />
              )}
            </motion.div>
          )}

          {activeTab === "report" && (
            <motion.div
              key="report"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm text-foreground">Daily Insights</h3>
                <button
                  onClick={handleGenerateReport}
                  disabled={reportLoading}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground disabled:opacity-50"
                >
                  {reportLoading ? "Generating..." : "Generate Report"}
                </button>
              </div>

              {report ? (
                <div className="prose prose-sm max-w-none">
                  <div
                    className="text-xs text-foreground leading-relaxed space-y-2 [&_h2]:text-sm [&_h2]:font-semibold [&_h2]:text-foreground [&_h2]:mt-4 [&_h2]:mb-2 [&_li]:text-muted-foreground [&_strong]:text-foreground [&_ul]:space-y-1"
                    dangerouslySetInnerHTML={{
                      __html: report
                        .replace(/## /g, "<h2>")
                        .replace(/\n\n/g, "</h2>")
                        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                        .replace(/- (.*?)(?=\n|$)/g, "<li>$1</li>")
                        .replace(/(<li>.*<\/li>)/gs, "<ul>$1</ul>"),
                    }}
                  />
                </div>
              ) : (
                <div className="text-center py-12">
                  <BarChart3 className="w-8 h-8 text-muted-foreground mx-auto mb-3 opacity-50" />
                  <p className="text-xs text-muted-foreground">
                    Generate a report to see your daily productivity insights and AI-powered recommendations.
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "settings" && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="space-y-4"
            >
              <h3 className="font-semibold text-sm text-foreground">Settings</h3>

              <div className="space-y-2">
                {[
                  { label: "AI Coaching Tone", value: "Concise" },
                  { label: "Voice Input Language", value: "English" },
                  { label: "Auto-Report Time", value: "6:00 PM" },
                  { label: "Privacy Mode", value: "Standard" },
                ].map((setting) => (
                  <div
                    key={setting.label}
                    className="flex items-center justify-between p-3 rounded-lg border border-border bg-card"
                  >
                    <span className="text-xs text-foreground">{setting.label}</span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      {setting.value}
                      <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-border">
                <div className="text-[10px] text-muted-foreground space-y-1">
                  <p>Glass AI v1.0.0</p>
                  <p>All data processed locally. AI calls use anonymized data only.</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ExtensionPopup;
