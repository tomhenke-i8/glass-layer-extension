import { useState } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useAgentRun } from "@/hooks/useAgentRun";
import { toast } from "sonner";
import {
  Linkedin, Mail, Calendar, HardDrive, Clock, FileText,
  Globe, MessageSquare, Search, Zap, Phone, ShoppingCart,
} from "lucide-react";

interface TaskTemplate {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: React.ReactNode;
  estimatedSteps: number;
  riskLevel: "low" | "medium" | "high";
  template_json: {
    steps: Array<{
      action_type: string;
      description: string;
      consent_required: boolean;
      params: Record<string, unknown>;
    }>;
  };
}

const TEMPLATES: TaskTemplate[] = [
  {
    id: "linkedin-outreach",
    title: "LinkedIn Outreach Campaign",
    description: "Send personalized connection requests and follow-up messages to prospects in your industry.",
    category: "Sales",
    icon: <Linkedin className="h-5 w-5" />,
    estimatedSteps: 6,
    riskLevel: "high",
    template_json: {
      steps: [
        { action_type: "web_navigate", description: "Open LinkedIn and navigate to search", consent_required: true, params: { url: "https://linkedin.com/search" } },
        { action_type: "web_type", description: "Search for target prospects by industry/title", consent_required: true, params: {} },
        { action_type: "web_screenshot", description: "Capture search results for review", consent_required: false, params: {} },
        { action_type: "web_click", description: "Open first prospect profile", consent_required: true, params: {} },
        { action_type: "web_click", description: "Send personalized connection request", consent_required: true, params: {} },
        { action_type: "send_email", description: "Send follow-up email with intro template", consent_required: true, params: {} },
      ],
    },
  },
  {
    id: "email-followup",
    title: "3-Email Follow-up Sequence",
    description: "Draft and send a 3-email nurture sequence to your unanswered contacts from this week.",
    category: "Email",
    icon: <Mail className="h-5 w-5" />,
    estimatedSteps: 5,
    riskLevel: "high",
    template_json: {
      steps: [
        { action_type: "api_call", description: "Scan inbox for unanswered emails from the past 7 days", consent_required: true, params: {} },
        { action_type: "web_screenshot", description: "Review list of contacts needing follow-up", consent_required: false, params: {} },
        { action_type: "send_email", description: "Send follow-up #1 — gentle check-in", consent_required: true, params: { template: "followup_1" } },
        { action_type: "wait", description: "Wait 2 days before next follow-up", consent_required: false, params: { delay_hours: 48 } },
        { action_type: "send_email", description: "Send follow-up #2 — value-add message", consent_required: true, params: { template: "followup_2" } },
      ],
    },
  },
  {
    id: "calendar-cleanup",
    title: "Weekly Calendar Optimization",
    description: "Review upcoming calendar events, suggest cancellations for low-priority meetings, and block focus time.",
    category: "Productivity",
    icon: <Calendar className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "medium",
    template_json: {
      steps: [
        { action_type: "api_call", description: "Fetch calendar events for next 7 days", consent_required: true, params: {} },
        { action_type: "web_screenshot", description: "Display weekly overview for review", consent_required: false, params: {} },
        { action_type: "api_call", description: "Identify low-priority meetings and suggest cancellations", consent_required: true, params: {} },
        { action_type: "api_call", description: "Block 2-hour focus time slots on open days", consent_required: true, params: {} },
      ],
    },
  },
  {
    id: "file-organization",
    title: "Desktop File Organization",
    description: "Scan your downloads folder, categorize files, and move them into organized directories.",
    category: "Productivity",
    icon: <HardDrive className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "medium",
    template_json: {
      steps: [
        { action_type: "file_operation", description: "Scan Downloads folder for unsorted files", consent_required: true, params: {} },
        { action_type: "web_screenshot", description: "Show categorized file list for approval", consent_required: false, params: {} },
        { action_type: "file_operation", description: "Create organized directories (Documents, Images, Receipts, etc.)", consent_required: true, params: {} },
        { action_type: "file_operation", description: "Move files into categorized folders", consent_required: true, params: {} },
      ],
    },
  },
  {
    id: "weekly-backup",
    title: "Weekly Data Backup",
    description: "Back up important documents and project files to your cloud storage provider.",
    category: "Maintenance",
    icon: <Clock className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "low",
    template_json: {
      steps: [
        { action_type: "file_operation", description: "Identify files modified in the past 7 days", consent_required: true, params: {} },
        { action_type: "file_operation", description: "Compress files into backup archive", consent_required: true, params: {} },
        { action_type: "api_call", description: "Upload backup to cloud storage", consent_required: true, params: {} },
      ],
    },
  },
  {
    id: "bill-pay",
    title: "Bill Payment Assistant",
    description: "Navigate to your utility/service provider websites and process pending bill payments.",
    category: "Finance",
    icon: <ShoppingCart className="h-5 w-5" />,
    estimatedSteps: 5,
    riskLevel: "high",
    template_json: {
      steps: [
        { action_type: "web_navigate", description: "Open billing portal", consent_required: true, params: {} },
        { action_type: "web_screenshot", description: "Capture current balance and due date", consent_required: false, params: {} },
        { action_type: "web_click", description: "Navigate to payment page", consent_required: true, params: {} },
        { action_type: "web_type", description: "Enter payment amount", consent_required: true, params: {} },
        { action_type: "web_click", description: "Submit payment", consent_required: true, params: {} },
      ],
    },
  },
  {
    id: "social-post",
    title: "Social Media Post",
    description: "Draft and publish a post to X (Twitter) with your provided content or AI-generated copy.",
    category: "Social",
    icon: <MessageSquare className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "high",
    template_json: {
      steps: [
        { action_type: "api_call", description: "Generate post copy based on your topic/input", consent_required: true, params: {} },
        { action_type: "web_screenshot", description: "Preview the draft post for your review", consent_required: false, params: {} },
        { action_type: "post_social", description: "Publish post to X", consent_required: true, params: { platform: "x" } },
      ],
    },
  },
  {
    id: "web-research",
    title: "Web Research Report",
    description: "Research a topic across multiple sources and compile a summary report with citations.",
    category: "Research",
    icon: <Globe className="h-5 w-5" />,
    estimatedSteps: 5,
    riskLevel: "low",
    template_json: {
      steps: [
        { action_type: "web_navigate", description: "Search for the research topic", consent_required: true, params: {} },
        { action_type: "web_screenshot", description: "Capture relevant sources", consent_required: false, params: {} },
        { action_type: "web_navigate", description: "Visit top 3 sources for detailed reading", consent_required: true, params: {} },
        { action_type: "web_screenshot", description: "Extract key findings from each source", consent_required: false, params: {} },
        { action_type: "file_operation", description: "Compile summary report with citations", consent_required: true, params: {} },
      ],
    },
  },
  {
    id: "cold-call",
    title: "Sales Cold Call Campaign",
    description: "Initiate voice calls to a list of leads with a scripted intro and log outcomes.",
    category: "Sales",
    icon: <Phone className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "high",
    template_json: {
      steps: [
        { action_type: "api_call", description: "Load lead list and call script", consent_required: true, params: {} },
        { action_type: "api_call", description: "Initiate voice call to first lead", consent_required: true, params: { type: "voice_call" } },
        { action_type: "web_screenshot", description: "Log call outcome and notes", consent_required: false, params: {} },
        { action_type: "send_email", description: "Send follow-up email to contacted leads", consent_required: true, params: {} },
      ],
    },
  },
  {
    id: "invoice-generator",
    title: "Invoice Generator",
    description: "Generate and send professional invoices based on your recent completed work or time entries.",
    category: "Finance",
    icon: <FileText className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "medium",
    template_json: {
      steps: [
        { action_type: "api_call", description: "Fetch recent time entries or completed tasks", consent_required: true, params: {} },
        { action_type: "file_operation", description: "Generate invoice PDF with line items", consent_required: true, params: {} },
        { action_type: "web_screenshot", description: "Preview invoice for approval", consent_required: false, params: {} },
        { action_type: "send_email", description: "Email invoice to client", consent_required: true, params: {} },
      ],
    },
  },
];

const CATEGORIES = ["All", ...Array.from(new Set(TEMPLATES.map(t => t.category)))];

const RISK_BADGE: Record<string, { variant: "default" | "secondary" | "destructive" }> = {
  low: { variant: "secondary" },
  medium: { variant: "default" },
  high: { variant: "destructive" },
};

export default function TaskTemplatesPage() {
  const [search, setSearch] = useState("");
  usePageTitle("Templates");
  const [category, setCategory] = useState("All");
  const { startRun, activeRun, isLoading } = useAgentRun();

  const filtered = TEMPLATES.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === "All" || t.category === category;
    return matchesSearch && matchesCategory;
  });

  const handleStart = async (template: TaskTemplate) => {
    if (activeRun) {
      toast.error("An agent is already running. Cancel it first.");
      return;
    }
    await startRun(template.title, template.template_json);
  };

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Task Templates</h1>
        <p className="text-muted-foreground">One-click agents ready to work for you. Each action requires your approval.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map(cat => (
            <Button
              key={cat}
              variant={category === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {/* Template grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(template => (
          <Card key={template.id} className="flex flex-col">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    {template.icon}
                  </div>
                  <div>
                    <CardTitle className="text-base">{template.title}</CardTitle>
                    <Badge variant="outline" className="text-xs mt-1">{template.category}</Badge>
                  </div>
                </div>
                <Badge variant={RISK_BADGE[template.riskLevel].variant} className="text-xs">
                  {template.riskLevel} risk
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between gap-4">
              <p className="text-sm text-muted-foreground">{template.description}</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  {template.estimatedSteps} steps
                </span>
                <Button
                  size="sm"
                  onClick={() => handleStart(template)}
                  disabled={isLoading || !!activeRun}
                >
                  Run Agent
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          No templates match your search. Try a different term.
        </div>
      )}
    </div>
  );
}
