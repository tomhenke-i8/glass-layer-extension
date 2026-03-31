import { useState } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  FileText, Plus, Trash2, ChevronRight, ChevronLeft,
  Sparkles, Clock, BarChart3, DollarSign, Brain, Zap,
  CheckCircle2, MessageCircle,
} from "lucide-react";

// ===== Interview Steps =====
const DIMENSIONS = [
  { id: "activity", label: "Activity Summary", icon: BarChart3, desc: "What sites and tasks were worked on" },
  { id: "productivity", label: "Productivity", icon: Clock, desc: "Time patterns, inefficiencies, automation opportunities" },
  { id: "money", label: "Money & Savings", icon: DollarSign, desc: "Shopping, subscriptions, deals, comparison tips" },
  { id: "problem_solving", label: "Problem-Solving", icon: Brain, desc: "Better search strategies, resources, communities" },
  { id: "health", label: "Health & Wellbeing", icon: CheckCircle2, desc: "Screen time, breaks, stress patterns" },
  { id: "learning", label: "Learning & Growth", icon: Sparkles, desc: "Courses, tutorials, skill development" },
  { id: "automation", label: "Tools & Automation", icon: Zap, desc: "Extensions, scripts, services to streamline workflows" },
  { id: "dev_opportunities", label: "Dev Opportunities", icon: FileText, desc: "App ideas, form-filling opportunities, integrations" },
];

const SCHEDULES = [
  { id: "daily", label: "Daily", desc: "End-of-day summary" },
  { id: "weekly", label: "Weekly", desc: "Sunday evening recap" },
  { id: "realtime", label: "Real-time", desc: "Triggered after each session" },
];

const FORMATS = [
  { id: "narrative", label: "Narrative", desc: "Prose-style insights and storytelling" },
  { id: "bullets", label: "Bullet Points", desc: "Quick-scan actionable list" },
  { id: "scorecard", label: "Scorecard", desc: "Metrics-first with scores and grades" },
];

interface ReportConfig {
  id: string;
  name: string;
  description: string | null;
  schedule: string;
  dimensions: string[];
  format_preferences: { format?: string; custom_instructions?: string };
  is_active: boolean;
  created_at: string;
}

export default function ReportConfigPage() {
  const { user } = useAuth();
  usePageTitle("Report Config");
  const queryClient = useQueryClient();
  const [showWizard, setShowWizard] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<{ role: string; content: string }[]>([]);

  // Wizard state
  const [configName, setConfigName] = useState("");
  const [selectedDimensions, setSelectedDimensions] = useState<string[]>(["activity", "productivity"]);
  const [selectedSchedule, setSelectedSchedule] = useState("daily");
  const [selectedFormat, setSelectedFormat] = useState("bullets");
  const [customInstructions, setCustomInstructions] = useState("");

  const { data: configs = [], isLoading } = useQuery({
    queryKey: ["report-configs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_configs")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as ReportConfig[];
    },
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("report_configs").insert({
        user_id: user.id,
        name: configName || "Custom Report",
        description: customInstructions || null,
        schedule: selectedSchedule,
        dimensions: selectedDimensions as any,
        format_preferences: { format: selectedFormat, custom_instructions: customInstructions } as any,
        is_active: true,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Report configuration created!");
      queryClient.invalidateQueries({ queryKey: ["report-configs"] });
      resetWizard();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("report_configs")
        .update({ is_active } as any)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["report-configs"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("report_configs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Configuration deleted");
      queryClient.invalidateQueries({ queryKey: ["report-configs"] });
    },
  });

  function resetWizard() {
    setShowWizard(false);
    setWizardStep(0);
    setConfigName("");
    setSelectedDimensions(["activity", "productivity"]);
    setSelectedSchedule("daily");
    setSelectedFormat("bullets");
    setCustomInstructions("");
    setChatMessages([]);
  }

  function toggleDimension(id: string) {
    setSelectedDimensions((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  }

  // Chat sidebar for custom requests
  async function handleChatSend() {
    if (!chatInput.trim()) return;
    const msg = chatInput.trim();
    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", content: msg }]);

    // Simple AI-powered config suggestion
    try {
      const { data, error } = await supabase.functions.invoke("daily-report", {
        body: {
          date: new Date().toISOString().split("T")[0],
          sessions: [{ goal: msg, title: "Config Chat", url: "config", completed_steps: 0, total_steps: 0, result: "chat", tags: [] }],
        },
      });
      const reply = data?.summary || "I've noted your preferences. You can adjust the dimensions and format in the wizard.";
      setChatMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Got it! Adjust the settings in the wizard to match your needs." },
      ]);
    }
  }

  const WIZARD_STEPS = [
    // Step 0: What matters?
    () => (
      <div className="space-y-4">
        <h3 className="text-lg font-bold">What matters to you?</h3>
        <p className="text-sm text-muted-foreground">
          Select the dimensions you want Glass AI to analyze in this report.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DIMENSIONS.map(({ id, label, icon: Icon, desc }) => {
            const selected = selectedDimensions.includes(id);
            return (
              <button
                key={id}
                onClick={() => toggleDimension(id)}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                  selected
                    ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                    : "border-border/50 hover:border-primary/30"
                }`}
              >
                <Icon className={`h-5 w-5 mt-0.5 flex-shrink-0 ${selected ? "text-primary" : "text-muted-foreground"}`} />
                <div>
                  <p className={`text-sm font-semibold ${selected ? "text-foreground" : "text-muted-foreground"}`}>{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    ),
    // Step 1: How often?
    () => (
      <div className="space-y-4">
        <h3 className="text-lg font-bold">How often?</h3>
        <p className="text-sm text-muted-foreground">When should this report be generated?</p>
        <div className="space-y-3">
          {SCHEDULES.map(({ id, label, desc }) => (
            <button
              key={id}
              onClick={() => setSelectedSchedule(id)}
              className={`flex items-center gap-4 w-full rounded-xl border p-4 text-left transition-all ${
                selectedSchedule === id
                  ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                  : "border-border/50 hover:border-primary/30"
              }`}
            >
              <Clock className={`h-5 w-5 ${selectedSchedule === id ? "text-primary" : "text-muted-foreground"}`} />
              <div>
                <p className="text-sm font-semibold">{label}</p>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    ),
    // Step 2: What format?
    () => (
      <div className="space-y-4">
        <h3 className="text-lg font-bold">What format?</h3>
        <p className="text-sm text-muted-foreground">Choose how your report should be structured.</p>
        <div className="space-y-3">
          {FORMATS.map(({ id, label, desc }) => (
            <button
              key={id}
              onClick={() => setSelectedFormat(id)}
              className={`flex items-center gap-4 w-full rounded-xl border p-4 text-left transition-all ${
                selectedFormat === id
                  ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                  : "border-border/50 hover:border-primary/30"
              }`}
            >
              <FileText className={`h-5 w-5 ${selectedFormat === id ? "text-primary" : "text-muted-foreground"}`} />
              <div>
                <p className="text-sm font-semibold">{label}</p>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    ),
    // Step 3: Name & custom instructions
    () => (
      <div className="space-y-4">
        <h3 className="text-lg font-bold">Final touches</h3>
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium text-foreground">Report Name</label>
            <Input
              value={configName}
              onChange={(e) => setConfigName(e.target.value)}
              placeholder="e.g. Daily Life Coach, Dev Opportunity Scanner"
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Custom Instructions (optional)</label>
            <Textarea
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              placeholder="e.g. Focus on insurance industry patterns. Flag any app development opportunities. Compare prices when I shop online."
              className="mt-1"
              rows={4}
            />
          </div>
        </div>
        <div className="rounded-xl border border-border/50 bg-card p-4">
          <p className="text-sm font-semibold mb-2">Preview</p>
          <div className="flex flex-wrap gap-1.5">
            {selectedDimensions.map((d) => (
              <Badge key={d} variant="secondary" className="text-xs">
                {DIMENSIONS.find((dim) => dim.id === d)?.label}
              </Badge>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            {SCHEDULES.find((s) => s.id === selectedSchedule)?.label} •{" "}
            {FORMATS.find((f) => f.id === selectedFormat)?.label} format
          </p>
        </div>
      </div>
    ),
  ];

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Report Configuration</h2>
          <p className="text-muted-foreground">Create and manage custom AI reports</p>
        </div>
        <Button onClick={() => setShowWizard(true)} className="gap-2">
          <Plus className="h-4 w-4" /> New Report Type
        </Button>
      </div>

      {/* Wizard */}
      {showWizard && (
        <div className="rounded-xl border border-primary/20 bg-card overflow-hidden">
          <div className="flex">
            {/* Interview flow */}
            <div className="flex-1 p-6">
              {/* Step indicator */}
              <div className="flex items-center gap-2 mb-6">
                {WIZARD_STEPS.map((_, i) => (
                  <div
                    key={i}
                    className={`h-1.5 flex-1 rounded-full transition-all ${
                      i <= wizardStep ? "bg-primary" : "bg-border"
                    }`}
                  />
                ))}
              </div>

              {WIZARD_STEPS[wizardStep]()}

              {/* Navigation */}
              <div className="flex justify-between mt-6">
                <Button
                  variant="ghost"
                  onClick={() => (wizardStep === 0 ? resetWizard() : setWizardStep((s) => s - 1))}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  {wizardStep === 0 ? "Cancel" : "Back"}
                </Button>
                {wizardStep < WIZARD_STEPS.length - 1 ? (
                  <Button onClick={() => setWizardStep((s) => s + 1)} disabled={wizardStep === 0 && selectedDimensions.length === 0}>
                    Next <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                ) : (
                  <Button
                    onClick={() => createMutation.mutate()}
                    disabled={createMutation.isPending}
                    className="gap-2"
                  >
                    <Sparkles className="h-4 w-4" />
                    {createMutation.isPending ? "Creating..." : "Create Report"}
                  </Button>
                )}
              </div>
            </div>

            {/* Chat sidebar */}
            <div className="w-80 border-l border-border/50 bg-muted/30 flex flex-col">
              <div className="p-3 border-b border-border/50 flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold">Chat with Glass AI</span>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[200px] max-h-[400px]">
                <div className="text-xs text-muted-foreground bg-secondary/50 rounded-lg p-2">
                  Need help? Describe what you want in your own words and I'll suggest settings.
                </div>
                {chatMessages.map((msg, i) => (
                  <div
                    key={i}
                    className={`text-xs rounded-lg p-2 ${
                      msg.role === "user"
                        ? "bg-primary/10 text-foreground ml-4"
                        : "bg-secondary/50 text-muted-foreground mr-4"
                    }`}
                  >
                    {msg.content.slice(0, 300)}
                  </div>
                ))}
              </div>
              <div className="p-3 border-t border-border/50 flex gap-2">
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask anything..."
                  className="text-xs h-8"
                  onKeyDown={(e) => e.key === "Enter" && handleChatSend()}
                />
                <Button size="sm" className="h-8 px-3" onClick={handleChatSend}>
                  ▶
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Existing configs */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : configs.length === 0 && !showWizard ? (
        <div className="rounded-xl border border-border/50 bg-card p-12 text-center">
          <FileText className="mx-auto mb-4 h-8 w-8 text-accent" />
          <p className="text-lg font-semibold">No report configurations yet</p>
          <p className="mt-1 text-muted-foreground">
            Create your first custom report to get personalized AI insights.
          </p>
          <Button onClick={() => setShowWizard(true)} className="mt-4 gap-2">
            <Plus className="h-4 w-4" /> Create Your First Report
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {configs.map((config) => (
            <div
              key={config.id}
              className="rounded-xl border border-border/50 bg-card px-6 py-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${config.is_active ? "bg-primary/10" : "bg-muted"}`}>
                  <FileText className={`h-5 w-5 ${config.is_active ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <div>
                  <p className="font-semibold">{config.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">
                      {config.schedule}
                    </Badge>
                    {(config.dimensions || []).slice(0, 3).map((d: string) => (
                      <Badge key={d} variant="secondary" className="text-xs">
                        {DIMENSIONS.find((dim) => dim.id === d)?.label || d}
                      </Badge>
                    ))}
                    {(config.dimensions || []).length > 3 && (
                      <span className="text-xs text-muted-foreground">
                        +{(config.dimensions || []).length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={config.is_active}
                  onCheckedChange={(checked) => toggleMutation.mutate({ id: config.id, is_active: checked })}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteMutation.mutate(config.id)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
