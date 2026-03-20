/**
 * InfluencerJourneyPreview — End-to-end view of a single influencer's campaign journey.
 * Shows: audit report, multi-touch sequence, timeline, and launch controls.
 */
import { useState } from "react";
import { getPublicOrigin } from "@/lib/public-url";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, ExternalLink, Copy, Check, Send, Play, Pause,
  Clock, Mail, MessageSquare, Youtube, Globe, Linkedin,
  BarChart3, Sparkles, Eye, ChevronDown, ChevronUp,
  User, Building2, MapPin, CalendarClock, Zap, Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const CHANNEL_ICONS: Record<string, React.ReactNode> = {
  x_dm: <MessageSquare className="h-3.5 w-3.5" />,
  linkedin_message: <Linkedin className="h-3.5 w-3.5" />,
  youtube_email: <Youtube className="h-3.5 w-3.5" />,
  contact_form: <Globe className="h-3.5 w-3.5" />,
  direct_email: <Mail className="h-3.5 w-3.5" />,
  email: <Mail className="h-3.5 w-3.5" />,
};

const CHANNEL_LABELS: Record<string, string> = {
  x_dm: "X DM",
  linkedin_message: "LinkedIn",
  youtube_email: "YouTube Email",
  contact_form: "Contact Form",
  direct_email: "Direct Email",
  email: "Email",
};

interface SequenceStep {
  subject?: string;
  body?: string;
  content?: string;
  delay_days?: number;
  channel?: string;
  type?: string;
}

interface ContactInfo {
  first_name?: string;
  last_name?: string;
  email?: string;
  title?: string;
  company_name?: string;
  location?: string;
  lead_status?: string;
  current_step?: string;
  last_contacted_at?: string;
  next_action_at?: string;
}

interface Props {
  contact: ContactInfo;
  campaignName: string;
  campaignStatus: string;
  steps: SequenceStep[];
  autonomyMode: string;
  auditSlug?: string | null;
  onBack: () => void;
  onLaunch?: () => void;
  onPause?: () => void;
}

export default function InfluencerJourneyPreview({
  contact,
  campaignName,
  campaignStatus,
  steps,
  autonomyMode,
  auditSlug,
  onBack,
  onLaunch,
  onPause,
}: Props) {
  const [activeTab, setActiveTab] = useState("journey");
  const [expandedStep, setExpandedStep] = useState<number | null>(0);
  const [editingStep, setEditingStep] = useState<number | null>(null);
  const [stepEdits, setStepEdits] = useState<Record<number, Partial<SequenceStep>>>({});
  const [copied, setCopied] = useState(false);

  const fullName = [contact.first_name, contact.last_name].filter(Boolean).join(" ") || "Unknown";
  const reportUrl = auditSlug ? `/s/${auditSlug}` : null;

  const getStepContent = (i: number) => {
    const step = steps[i];
    const edits = stepEdits[i] || {};
    return {
      subject: edits.subject ?? step?.subject ?? `Step ${i + 1}`,
      body: edits.body ?? step?.body ?? step?.content ?? "",
      delay_days: step?.delay_days ?? (i === 0 ? 0 : 3),
      channel: step?.channel ?? "email",
    };
  };

  const getStepStatus = (i: number): "completed" | "active" | "pending" => {
    const currentStepStr = contact.current_step;
    if (!currentStepStr) return i === 0 ? "active" : "pending";
    const currentIdx = parseInt(currentStepStr.replace(/\D/g, ""), 10);
    if (isNaN(currentIdx)) return "pending";
    if (i < currentIdx) return "completed";
    if (i === currentIdx) return "active";
    return "pending";
  };

  const copyReportLink = () => {
    if (!reportUrl) return;
    navigator.clipboard.writeText(`${window.location.origin}${reportUrl}`);
    setCopied(true);
    toast.success("Report link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const totalDays = steps.reduce((sum, s, i) => sum + (s.delay_days ?? (i === 0 ? 0 : 3)), 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={onBack} className="mt-0.5">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg font-bold truncate">{fullName}</h1>
            <Badge variant="outline" className="text-[10px]">{contact.lead_status || "preview"}</Badge>
            <Badge variant="outline" className="text-[10px] gap-1">
              {autonomyMode === "autopilot" ? <Zap className="h-2.5 w-2.5" /> : <Shield className="h-2.5 w-2.5" />}
              {autonomyMode}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {campaignName} • {steps.length} touches over ~{totalDays} days
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          {campaignStatus === "active" ? (
            <Button variant="outline" size="sm" onClick={onPause} className="gap-1.5">
              <Pause className="h-3 w-3" /> Pause
            </Button>
          ) : (
            <Button size="sm" onClick={onLaunch} className="gap-1.5">
              <Play className="h-3 w-3" /> Launch
            </Button>
          )}
        </div>
      </div>

      {/* Contact Card */}
      <Card className="border-border/50">
        <CardContent className="p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            {contact.email && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{contact.email}</span>
              </div>
            )}
            {contact.title && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <User className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{contact.title}</span>
              </div>
            )}
            {contact.company_name && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Building2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{contact.company_name}</span>
              </div>
            )}
            {contact.location && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{contact.location}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="journey" className="gap-1.5">
            <CalendarClock className="h-3.5 w-3.5" /> Journey
          </TabsTrigger>
          <TabsTrigger value="report" className="gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" /> Report
          </TabsTrigger>
        </TabsList>

        {/* Journey Tab — Timeline + Sequence */}
        <TabsContent value="journey" className="mt-4 space-y-1">
          {steps.length === 0 ? (
            <Card className="border-dashed border-border/50">
              <CardContent className="p-8 text-center text-muted-foreground text-sm">
                <Sparkles className="h-8 w-8 mx-auto mb-3 opacity-50" />
                No sequence steps yet. Use the Agent to generate a personalized outreach sequence.
              </CardContent>
            </Card>
          ) : (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-[19px] top-6 bottom-6 w-px bg-border" />

              {steps.map((_, i) => {
                const step = getStepContent(i);
                const status = getStepStatus(i);
                const isExpanded = expandedStep === i;
                const isEditing = editingStep === i;

                return (
                  <div key={i} className="relative pl-12 pb-4">
                    {/* Timeline dot */}
                    <div
                      className={cn(
                        "absolute left-2.5 top-1.5 h-5 w-5 rounded-full border-2 flex items-center justify-center z-10",
                        status === "completed" && "bg-primary border-primary text-primary-foreground",
                        status === "active" && "bg-background border-primary animate-pulse",
                        status === "pending" && "bg-background border-border"
                      )}
                    >
                      {status === "completed" && <Check className="h-3 w-3" />}
                      {status === "active" && <div className="h-2 w-2 rounded-full bg-primary" />}
                    </div>

                    <Card
                      className={cn(
                        "border-border/50 cursor-pointer transition-colors",
                        status === "active" && "border-primary/30 bg-primary/5",
                        isExpanded && "ring-1 ring-primary/20"
                      )}
                      onClick={() => setExpandedStep(isExpanded ? null : i)}
                    >
                      <CardContent className="p-3">
                        {/* Step header */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-muted-foreground">
                              Touch {i + 1}
                            </span>
                            <Badge variant="outline" className="text-[10px] gap-1">
                              {CHANNEL_ICONS[step.channel] || <Mail className="h-3 w-3" />}
                              {CHANNEL_LABELS[step.channel] || step.channel}
                            </Badge>
                            {step.delay_days > 0 && (
                              <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                <Clock className="h-2.5 w-2.5" /> Day {steps.slice(0, i).reduce((s, st, idx) => s + (st.delay_days ?? (idx === 0 ? 0 : 3)), 0) + step.delay_days}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px]",
                                status === "completed" && "bg-primary/10 text-primary",
                                status === "active" && "bg-yellow-500/10 text-yellow-600",
                                status === "pending" && "bg-muted text-muted-foreground"
                              )}
                            >
                              {status}
                            </Badge>
                            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          </div>
                        </div>

                        {/* Subject preview */}
                        <p className="text-sm font-medium mt-1.5 truncate">{step.subject}</p>

                        {/* Expanded content */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden"
                            >
                              <Separator className="my-3" />

                              {isEditing ? (
                                <div className="space-y-2">
                                  <input
                                    className="w-full px-3 py-1.5 text-sm border rounded-md bg-background"
                                    value={step.subject}
                                    onChange={(e) =>
                                      setStepEdits((prev) => ({
                                        ...prev,
                                        [i]: { ...prev[i], subject: e.target.value },
                                      }))
                                    }
                                    placeholder="Subject line"
                                  />
                                  <Textarea
                                    value={step.body}
                                    onChange={(e) =>
                                      setStepEdits((prev) => ({
                                        ...prev,
                                        [i]: { ...prev[i], body: e.target.value },
                                      }))
                                    }
                                    className="min-h-[120px] text-sm font-mono"
                                  />
                                  <div className="flex gap-2 justify-end">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingStep(null);
                                      }}
                                    >
                                      Cancel
                                    </Button>
                                    <Button
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingStep(null);
                                        toast.success(`Touch ${i + 1} updated`);
                                      }}
                                    >
                                      Save
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="text-sm whitespace-pre-wrap bg-muted/50 rounded-md p-3">
                                    {step.body || "No content yet — the Agent will generate this."}
                                  </div>

                                  {/* Report link injection hint */}
                                  {i === 0 && reportUrl && (
                                    <div className="mt-2 p-2 rounded-md bg-primary/5 border border-primary/10 text-xs text-primary flex items-center gap-2">
                                      <BarChart3 className="h-3.5 w-3.5 shrink-0" />
                                      Audit report link auto-included: {window.location.origin}{reportUrl}
                                    </div>
                                  )}

                                  <div className="flex gap-2 mt-3">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="gap-1.5"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingStep(i);
                                      }}
                                    >
                                      <Sparkles className="h-3 w-3" /> Edit
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="gap-1.5"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        navigator.clipboard.writeText(
                                          `Subject: ${step.subject}\n\n${step.body}`
                                        );
                                        toast.success("Copied to clipboard");
                                      }}
                                    >
                                      <Copy className="h-3 w-3" /> Copy
                                    </Button>
                                  </div>
                                </>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </CardContent>
                    </Card>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Report Tab — Embedded micro-site */}
        <TabsContent value="report" className="mt-4">
          {reportUrl ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-sm">Creator Intelligence Audit</h3>
                  <p className="text-xs text-muted-foreground">
                    Personalized revenue-gap report for {fullName}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={copyReportLink}>
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied ? "Copied!" : "Copy Link"}
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => window.open(reportUrl, "_blank")}>
                    <ExternalLink className="h-3 w-3" /> Open
                  </Button>
                </div>
              </div>

              <div className="rounded-lg border border-border/50 overflow-hidden bg-background">
                <iframe
                  src={reportUrl}
                  className="w-full h-[500px] border-0"
                  title={`Audit report for ${fullName}`}
                  sandbox="allow-scripts allow-same-origin"
                />
              </div>
            </div>
          ) : (
            <Card className="border-dashed border-border/50">
              <CardContent className="p-8 text-center text-muted-foreground text-sm">
                <BarChart3 className="h-8 w-8 mx-auto mb-3 opacity-50" />
                <p className="font-medium">No audit report yet</p>
                <p className="text-xs mt-1">
                  Run a Creator Intelligence Audit from the Agent tab to generate a shareable report for this influencer.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
