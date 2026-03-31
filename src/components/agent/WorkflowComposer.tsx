import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, GripVertical, Play, Save, ArrowRight, Workflow, Sparkles } from "lucide-react";
import { useAgentWorkflows, type WorkflowStep } from "@/hooks/useAgentWorkflows";
import { toast } from "sonner";

const PRESET_STEPS = [
  { label: "Site Audit", goal: "Crawl and audit the website for SEO, accessibility, UX, and content issues", category: "audit" },
  { label: "Lead Enrichment", goal: "Discover contact info (emails, social profiles) for decision-makers at the target company", category: "outreach" },
  { label: "Draft Outreach Email", goal: "Write a personalized outreach email referencing specific audit findings", category: "outreach" },
  { label: "Content Analysis", goal: "Analyze the last 30 posts/videos for brand consistency, engagement patterns, and content gaps", category: "influencer" },
  { label: "Thumbnail Score", goal: "Score the last 20 YouTube thumbnails for click-worthiness and suggest improvements", category: "influencer" },
  { label: "Competitor Intel", goal: "Research top 5 competitors and identify differentiators and weaknesses", category: "research" },
  { label: "Generate Report", goal: "Generate a professional PDF-ready audit report with scores and recommendations", category: "report" },
  { label: "CRM Update", goal: "Create or update contact/company/deal records in CRM based on findings", category: "crm" },
  { label: "Brand Voice Audit", goal: "Analyze brand tone, messaging consistency across platforms", category: "influencer" },
  { label: "Engagement Analysis", goal: "Analyze posting schedule, engagement windows, and audience response patterns", category: "influencer" },
  { label: "Content Calendar", goal: "Generate a 30-day content calendar based on audience analysis and trending topics", category: "influencer" },
  { label: "Rate Card Generator", goal: "Calculate sponsorship market rates based on engagement metrics and audience size", category: "influencer" },
  { label: "Audience Overlap", goal: "Identify audience overlap with competitors and find untapped niches", category: "research" },
  { label: "Influencer Discovery", goal: "Find and score relevant influencers in the target industry by reach, engagement rate, and content alignment", category: "outreach" },
  { label: "Influencer Outreach Draft", goal: "Draft personalized outreach messages to selected influencers referencing their specific content and audience fit", category: "outreach" },
];

const PRESET_WORKFLOWS = [
  {
    name: "Website Audit → Outreach Pipeline",
    description: "Audit a website, find decision-makers, draft personalized outreach",
    steps: [
      { step_index: 0, label: "Site Audit", goal: "Crawl and audit the website for SEO, accessibility, UX, and content issues", config: {}, pass_output_as: "context" as const },
      { step_index: 1, label: "Lead Enrichment", goal: "Discover contact info (emails, social profiles) for decision-makers at the target company", config: {}, pass_output_as: "context" as const },
      { step_index: 2, label: "Draft Outreach Email", goal: "Write a personalized outreach email referencing specific audit findings", config: {}, pass_output_as: "context" as const },
      { step_index: 3, label: "CRM Update", goal: "Create or update contact/company/deal records in CRM based on findings", config: {}, pass_output_as: "none" as const },
    ],
    category: "sales",
  },
  {
    name: "Influencer Content Audit",
    description: "Analyze a creator's content, score thumbnails, generate improvement report",
    steps: [
      { step_index: 0, label: "Content Analysis", goal: "Analyze the last 30 posts/videos for brand consistency, engagement patterns, and content gaps", config: {}, pass_output_as: "context" as const },
      { step_index: 1, label: "Thumbnail Score", goal: "Score the last 20 YouTube thumbnails for click-worthiness and suggest improvements", config: {}, pass_output_as: "context" as const },
      { step_index: 2, label: "Engagement Analysis", goal: "Analyze posting schedule, engagement windows, and audience response patterns", config: {}, pass_output_as: "context" as const },
      { step_index: 3, label: "Generate Report", goal: "Generate a professional PDF-ready audit report with scores and recommendations", config: {}, pass_output_as: "none" as const },
    ],
    category: "influencer",
  },
  {
    name: "Competitor Intelligence Brief",
    description: "Research competitors, identify gaps, generate actionable report",
    steps: [
      { step_index: 0, label: "Competitor Intel", goal: "Research top 5 competitors and identify differentiators and weaknesses", config: {}, pass_output_as: "context" as const },
      { step_index: 1, label: "Audience Overlap", goal: "Identify audience overlap with competitors and find untapped niches", config: {}, pass_output_as: "context" as const },
      { step_index: 2, label: "Generate Report", goal: "Generate a professional PDF-ready competitive intelligence report", config: {}, pass_output_as: "none" as const },
    ],
    category: "research",
  },
  {
    name: "Creator Monetization Toolkit",
    description: "Analyze content, calculate rate card, generate content calendar",
    steps: [
      { step_index: 0, label: "Content Analysis", goal: "Analyze the last 30 posts/videos for brand consistency, engagement patterns, and content gaps", config: {}, pass_output_as: "context" as const },
      { step_index: 1, label: "Rate Card Generator", goal: "Calculate sponsorship market rates based on engagement metrics and audience size", config: {}, pass_output_as: "context" as const },
      { step_index: 2, label: "Content Calendar", goal: "Generate a 30-day content calendar based on audience analysis and trending topics", config: {}, pass_output_as: "none" as const },
    ],
    category: "influencer",
  },
  {
    name: "Influencer Finder & Outreach",
    description: "Discover influencers in your industry, score them for fit, and draft personalized outreach",
    steps: [
      { step_index: 0, label: "Influencer Discovery", goal: "Find and score relevant influencers in the target industry by reach, engagement rate, and content alignment", config: {}, pass_output_as: "context" as const },
      { step_index: 1, label: "Content Analysis", goal: "Analyze top influencers' recent content for brand alignment and collaboration opportunities", config: {}, pass_output_as: "context" as const },
      { step_index: 2, label: "Generate Report", goal: "Generate a scored ranking report of influencers with fit assessment and outreach priority", config: {}, pass_output_as: "context" as const },
      { step_index: 3, label: "Influencer Outreach Draft", goal: "Draft personalized outreach messages to selected influencers referencing their specific content and audience fit", config: {}, pass_output_as: "context" as const },
      { step_index: 4, label: "CRM Update", goal: "Create contact records for scored influencers in CRM with engagement data", config: {}, pass_output_as: "none" as const },
    ],
    category: "outreach",
  },
];

interface WorkflowComposerProps {
  onClose: () => void;
  onWorkflowCreated?: () => void;
}

export function WorkflowComposer({ onClose, onWorkflowCreated }: WorkflowComposerProps) {
  const { createWorkflow } = useAgentWorkflows();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [steps, setSteps] = useState<WorkflowStep[]>([]);
  const [saving, setSaving] = useState(false);
  const [presetFilter, setPresetFilter] = useState<string>("all");

  const loadPresetWorkflow = (preset: typeof PRESET_WORKFLOWS[0]) => {
    setName(preset.name);
    setDescription(preset.description);
    setSteps(preset.steps);
    toast.success(`Loaded "${preset.name}" template`);
  };

  const addStep = (preset?: typeof PRESET_STEPS[0]) => {
    const newStep: WorkflowStep = {
      step_index: steps.length,
      label: preset?.label || "New Step",
      goal: preset?.goal || "",
      config: {},
      pass_output_as: "context",
    };
    setSteps([...steps, newStep]);
  };

  const removeStep = (index: number) => {
    setSteps(steps.filter((_, i) => i !== index).map((s, i) => ({ ...s, step_index: i })));
  };

  const updateStep = (index: number, updates: Partial<WorkflowStep>) => {
    setSteps(steps.map((s, i) => i === index ? { ...s, ...updates } : s));
  };

  const handleSave = async () => {
    if (!name.trim()) { toast.error("Name required"); return; }
    if (steps.length < 2) { toast.error("Add at least 2 steps"); return; }
    setSaving(true);
    const result = await createWorkflow(name, description, steps);
    setSaving(false);
    if (result) {
      onWorkflowCreated?.();
      onClose();
    }
  };

  const filteredPresets = presetFilter === "all"
    ? PRESET_STEPS
    : PRESET_STEPS.filter(p => p.category === presetFilter);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Workflow className="h-5 w-5 text-primary" />
            Workflow Composer
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>✕</Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Chain agent steps together. Output from each step flows into the next.
        </p>
      </CardHeader>

      <CardContent className="flex-1 overflow-y-auto space-y-4">
        {/* Quick-start templates */}
        {steps.length === 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-medium text-muted-foreground">Quick Start — Load a Template</h4>
            <div className="grid grid-cols-1 gap-2">
              {PRESET_WORKFLOWS.map(pw => (
                <Button
                  key={pw.name}
                  variant="outline"
                  className="h-auto py-2 px-3 justify-start text-left"
                  onClick={() => loadPresetWorkflow(pw)}
                >
                  <div>
                    <div className="text-xs font-medium">{pw.name}</div>
                    <div className="text-[10px] text-muted-foreground">{pw.description} · {pw.steps.length} steps</div>
                  </div>
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Name + Description */}
        <div className="space-y-2">
          <Input
            placeholder="Workflow name (e.g., Site Audit → Outreach Pipeline)"
            value={name}
            onChange={e => setName(e.target.value)}
          />
          <Textarea
            placeholder="Brief description..."
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={2}
            className="text-xs"
          />
        </div>

        {/* Steps */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Steps ({steps.length})
          </h4>
          {steps.map((step, i) => (
            <Card key={i} className="border-dashed">
              <CardContent className="p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                  <Badge variant="outline" className="text-[10px]">Step {i + 1}</Badge>
                  <Input
                    value={step.label}
                    onChange={e => updateStep(i, { label: e.target.value })}
                    className="h-7 text-xs flex-1"
                    placeholder="Step label"
                  />
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeStep(i)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
                <Textarea
                  value={step.goal}
                  onChange={e => updateStep(i, { goal: e.target.value })}
                  className="text-xs min-h-[60px]"
                  placeholder="What should this step accomplish?"
                />
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground">Output handling:</span>
                  <Select
                    value={step.pass_output_as}
                    onValueChange={v => updateStep(i, { pass_output_as: v as WorkflowStep["pass_output_as"] })}
                  >
                    <SelectTrigger className="h-7 w-32 text-[10px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="context">Pass as context</SelectItem>
                      <SelectItem value="input">Pass as input</SelectItem>
                      <SelectItem value="none">Don't pass</SelectItem>
                    </SelectContent>
                  </Select>
                  {i < steps.length - 1 && (
                    <ArrowRight className="h-3 w-3 text-primary ml-auto" />
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Add from presets */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <h4 className="text-xs font-medium">Add Step</h4>
            <Select value={presetFilter} onValueChange={setPresetFilter}>
              <SelectTrigger className="h-6 w-24 text-[10px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="audit">Audit</SelectItem>
                <SelectItem value="outreach">Outreach</SelectItem>
                <SelectItem value="influencer">Influencer</SelectItem>
                <SelectItem value="research">Research</SelectItem>
                <SelectItem value="report">Report</SelectItem>
                <SelectItem value="crm">CRM</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {filteredPresets.map(preset => (
              <Button
                key={preset.label}
                variant="outline"
                size="sm"
                onClick={() => addStep(preset)}
                className="text-[10px] h-7"
              >
                <Plus className="h-3 w-3 mr-1" />
                {preset.label}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() => addStep()}
              className="text-[10px] h-7 border-dashed"
            >
              <Plus className="h-3 w-3 mr-1" />
              Custom Step
            </Button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <Button onClick={handleSave} disabled={saving || steps.length < 2} className="flex-1 gap-1.5">
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save Workflow"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
