import { useState } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp, Users, Mail, Calendar, Target, ArrowRight,
  BarChart3, Clock, Search, MessageCircle,
  FileText, Sparkles, Phone, DollarSign, Zap, Globe,
  Shield, Rocket, RefreshCw, HeartPulse, ClipboardList, Scale, Megaphone,
  Paperclip
} from "lucide-react";
import ActiveProjectsPanel from "@/components/home/ActiveProjectsPanel";
import EmailTriageWidget from "@/components/email/EmailTriageWidget";
import ContextualNudge from "@/components/ContextualNudge";
import { usePersona } from "@/hooks/usePersona";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useGlobalChat } from "@/contexts/GlobalChatContext";

// Flagship AGENT TASKS — pre-configured, run through the same agent engine
const FLAGSHIP_AGENT_TASKS = [
  {
    icon: Sparkles,
    title: "Create a New Task",
    description: "Describe what you need done and Glass will build an agent task with steps you can edit and run.",
    action: "I want to create a custom task. Here's what I need help with:",
    tag: "Start Here",
  },
  {
    icon: Shield,
    title: "Audit My Website",
    description: "Full marketing, SEO, and accessibility analysis. Professional report in 30 seconds — powered by SiteElev8 engine.",
    action: "Run a full website audit on my site — marketing score, SEO, accessibility, and modern standards analysis",
    tag: "Agent Task",
  },
  {
    icon: Globe,
    title: "Launch a Business Site",
    description: "One-click professional website with your domain, lead capture, and email. Hosted and managed by Glass.",
    action: "Launch a professional website for my business with custom domain, lead capture forms, and business email setup",
    tag: "Agent Task",
  },
  {
    icon: RefreshCw,
    title: "Refresh My Website",
    description: "Is your site outdated? Glass audits it against modern standards, then rebuilds it — same domain, better everything.",
    action: "Analyze my current website against modern standards and propose a complete refresh",
    tag: "Coming Soon",
  },
  {
    icon: Megaphone,
    title: "Influencer Outreach",
    description: "Find, research, and draft personalized outreach to influencers in your niche. Includes channel analysis, talking points, and email drafts.",
    action: "Run an influencer outreach campaign: research top influencers in my industry, analyze their content and audience, then draft personalized outreach emails with talking points and a compelling offer",
    tag: "Agent Task",
  },
  {
    icon: Rocket,
    title: "Career Intelligence",
    description: "AI-powered career strategy: discovery chat, resume analysis, skills roadmap, interview prep, and outreach planning — all in one flow.",
    action: "/career",
    tag: "New",
    isRoute: true,
  },
];

// Benefits Broker specific tasks
const BENEFITS_BROKER_TASKS = [
  {
    icon: ClipboardList,
    title: "Plan Comparison",
    description: "Create a side-by-side benefits plan comparison for your client's open enrollment. Medical, dental, vision.",
    action: "Create a professional benefits plan comparison document with medical, dental, and vision tiers for my client's open enrollment",
    tag: "Agent Task",
  },
  {
    icon: HeartPulse,
    title: "Open Enrollment Kit",
    description: "Generate employee-facing enrollment guides, FAQs, and timeline communications. Plain language, compliant.",
    action: "Create an open enrollment communication kit with employee guides, FAQ sheets, and enrollment timeline",
    tag: "Agent Task",
  },
  {
    icon: Scale,
    title: "Renewal Analysis",
    description: "Analyze renewal rates vs. current plans. Identify cost drivers, negotiation points, and alternative carriers.",
    action: "Help me prepare a renewal analysis presentation comparing current rates with the proposed renewal and market alternatives",
    tag: "Agent Task",
  },
];

const ACTION_PROMPTS = [
  { icon: Phone, label: "Prep for my next call", prompt: "Help me prepare talking points for my next scheduled call" },
  { icon: Mail, label: "Draft a follow-up", prompt: "Draft a follow-up email for my most recent meeting" },
  { icon: Target, label: "Find new leads", prompt: "Help me identify potential leads in my target market" },
  { icon: FileText, label: "Write a proposal", prompt: "Help me draft a proposal for a prospective client" },
  { icon: Sparkles, label: "Campaign ideas", prompt: "Suggest outreach campaign ideas based on my pipeline" },
  { icon: BarChart3, label: "Weekly summary", prompt: "Give me a summary of my sales activity this week" },
];

const QUICK_NAV = [
  { label: "Pipeline", to: "/deals", icon: TrendingUp },
  { label: "Campaigns", to: "/campaigns", icon: Mail },
  { label: "Contacts", to: "/contacts", icon: Users },
  { label: "Calendar", to: "/scheduling", icon: Calendar },
];

function useKpiData() {
  const { user } = useAuth();
  // Cache KPI data for 5 minutes — manual refresh still available via refetchAll
  // Reduce to staleTime: 0 when live traffic requires real-time freshness
  const freshOpts = { staleTime: 5 * 60_000, refetchOnMount: true as const };

  const { data: deals, dataUpdatedAt: dealsUpdated, refetch: refetchDeals } = useQuery({
    queryKey: ["kpi-deals", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("deals")
        .select("id, value_cents, stage")
        .eq("user_id", user!.id)
        .not("stage", "in", "(\"won\",\"lost\")");
      return data || [];
    },
    enabled: !!user,
    ...freshOpts,
  });

  const { data: bookings, refetch: refetchBookings } = useQuery({
    queryKey: ["kpi-bookings-week", user?.id],
    queryFn: async () => {
      const now = new Date();
      const weekEnd = new Date(now);
      weekEnd.setDate(weekEnd.getDate() + 7);
      const { data } = await supabase
        .from("bookings")
        .select("id")
        .eq("user_id", user!.id)
        .eq("status", "confirmed")
        .gte("scheduled_time", now.toISOString())
        .lte("scheduled_time", weekEnd.toISOString());
      return data || [];
    },
    enabled: !!user,
    ...freshOpts,
  });

  const { data: emailsSent, refetch: refetchEmails } = useQuery({
    queryKey: ["kpi-emails", user?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from("email_tracking")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user!.id);
      return count || 0;
    },
    enabled: !!user,
    ...freshOpts,
  });

  const { data: contactCount, refetch: refetchContacts } = useQuery({
    queryKey: ["kpi-contacts", user?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from("contacts")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user!.id);
      return count || 0;
    },
    enabled: !!user,
    ...freshOpts,
  });

  const pipelineValue = (deals || []).reduce((sum, d) => sum + (d.value_cents || 0), 0);
  const activeDeals = (deals || []).length;
  const meetingsThisWeek = (bookings || []).length;

  const refetchAll = () => {
    refetchDeals();
    refetchBookings();
    refetchEmails();
    refetchContacts();
  };

  return {
    pipeline: pipelineValue > 0 ? `$${(pipelineValue / 100).toLocaleString()}` : "$0",
    pipelineSub: `${activeDeals} active deal${activeDeals !== 1 ? "s" : ""}`,
    meetings: String(meetingsThisWeek),
    meetingsSub: `meeting${meetingsThisWeek !== 1 ? "s" : ""} this week`,
    emails: String(emailsSent || 0),
    emailsSub: "emails sent",
    contacts: String(contactCount || 0),
    contactsSub: "in your CRM",
    lastUpdatedAt: dealsUpdated || Date.now(),
    refetchAll,
  };
}

function formatKpiTime(ts: number) {
  const diff = Date.now() - ts;
  if (diff < 5000) return "just now";
  const secs = Math.floor(diff / 1000);
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

export default function ProfessionalHome({ displayName }: { displayName?: string }) {
  const navigate = useNavigate();
  const { professionalFlavor } = usePersona();
  const [searchQuery, setSearchQuery] = useState("");
  const { openChat: globalOpenChat } = useGlobalChat();
  const kpi = useKpiData();

  const isBenefitsBroker = professionalFlavor === "benefits-broker";
  const agentTasks = isBenefitsBroker
    ? [...BENEFITS_BROKER_TASKS, ...FLAGSHIP_AGENT_TASKS]
    : FLAGSHIP_AGENT_TASKS;

  const KPI_CARDS = [
    { label: "Pipeline", value: kpi.pipeline, sub: kpi.pipelineSub, icon: DollarSign, color: "text-success" },
    { label: "This Week", value: kpi.meetings, sub: kpi.meetingsSub, icon: Calendar, color: "text-primary" },
    { label: "Outreach", value: kpi.emails, sub: kpi.emailsSub, icon: Mail, color: "text-accent" },
    { label: "Contacts", value: kpi.contacts, sub: kpi.contactsSub, icon: Users, color: "text-primary" },
  ];

  const openChat = (query: string) => {
    globalOpenChat(query);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      openChat(searchQuery.trim());
      setSearchQuery("");
    }
  };

  // Check if user has any data for the "Needs Attention" section
  const hasData = kpi.contacts !== "0" || kpi.emails !== "0";

  return (
    <div className="space-y-8 animate-slide-up max-w-5xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            {getGreeting()}{displayName ? `, ${displayName}` : ""}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Your command center — pipeline, outreach, and actions at a glance.
          </p>
        </div>
        <div className="flex gap-2">
          {QUICK_NAV.map(q => (
            <Button key={q.label} variant="outline" size="sm" className="gap-1.5 text-xs" asChild>
              <Link to={q.to}>
                <q.icon className="h-3.5 w-3.5" />
                {q.label}
              </Link>
            </Button>
          ))}
        </div>
      </motion.div>

      <ContextualNudge surface="dashboard" trigger="milestone" condition={hasData} />

      {/* KPI Strip */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <div className="flex items-center justify-end gap-2 mb-2">
          <span className="text-[10px] text-muted-foreground">
            Updated {formatKpiTime(kpi.lastUpdatedAt)}
          </span>
          <button
            onClick={kpi.refetchAll}
            className="text-muted-foreground hover:text-primary transition-colors p-0.5 rounded"
            title="Refresh stats"
          >
            <RefreshCw className="h-3 w-3" />
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {KPI_CARDS.map((kpi) => (
          <Card key={kpi.label} className="border-border bg-card/80 backdrop-blur-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{kpi.label}</span>
                <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
              </div>
              <p className="text-2xl font-bold text-foreground tracking-tight">{kpi.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{kpi.sub}</p>
            </CardContent>
          </Card>
        ))}
        </div>
      </motion.div>

      {/* Search */}
      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        onSubmit={handleSearch}
        className="relative"
      >
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="What do you need done? e.g. 'Follow up with Sarah from Acme'"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-12 rounded-xl border-border bg-card pl-12 pr-14 text-sm placeholder:text-muted-foreground/60 focus-visible:ring-primary/50"
        />
        <button
          type="button"
          onClick={() => document.getElementById("pro-file-input")?.click()}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
          title="Attach a document"
        >
          <Paperclip className="h-5 w-5" />
        </button>
        <input
          id="pro-file-input"
          type="file"
          className="hidden"
          multiple
          accept="image/*,.pdf,.csv,.json,.txt,.md,.doc,.docx"
          onChange={(e) => {
            if (e.target.files) {
              const names = Array.from(e.target.files).map(f => f.name).join(", ");
              setSearchQuery(prev => `${prev}[Attached: ${names}] `);
            }
            e.target.value = "";
          }}
        />
      </motion.form>

      {/* Flagship Agent Tasks */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.18 }}
      >
        <div className="flex items-center gap-2 mb-4">
          <Rocket className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">One-Click Agent Tasks</h2>
          <span className="text-xs text-muted-foreground ml-auto">Powered by Glass Agent</span>
        </div>
        <div className={`grid gap-4 ${agentTasks.length > 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-3'}`}>
          {agentTasks.map((task, i) => (
            <motion.button
              key={task.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22 + i * 0.06 }}
              onClick={() => {
                if ((task as any).isRoute) {
                  navigate((task as any).action);
                } else if (task.tag === "Coming Soon") {
                  openChat(task.action);
                } else {
                  navigate(`/task-workspace?task=${encodeURIComponent(task.action)}`);
                }
              }}
              className="relative text-left p-5 rounded-xl border border-border bg-card/80 hover:border-primary/30 hover:bg-secondary/30 transition-all group"
            >
              <div className="absolute top-3 right-3">
                <Badge variant={task.tag === "Agent Task" ? "default" : "secondary"} className="text-[10px] px-2 py-0">
                  <Zap className="w-2.5 h-2.5 mr-1" />
                  {task.tag}
                </Badge>
              </div>
              <task.icon className="w-7 h-7 text-primary mb-3" />
              <h3 className="font-semibold text-foreground text-sm mb-1">{task.title}</h3>
              <p className="text-xs text-muted-foreground mb-3 leading-relaxed">{task.description}</p>
              <span className="text-xs text-primary flex items-center gap-1 group-hover:gap-2 transition-all">
                {task.tag === "Coming Soon" ? "Notify me" : "Run this task"} <ArrowRight className="w-3 h-3" />
              </span>
            </motion.button>
          ))}
        </div>
        <div className="mt-3 text-center">
          <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-foreground gap-1" onClick={() => navigate("/marketplace")}>
            Browse all agent tasks <ArrowRight className="w-3 h-3" />
          </Button>
        </div>
      </motion.section>

      {/* Email Intelligence */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.22 }}
      >
        <EmailTriageWidget />
      </motion.div>

      {/* Live Projects */}
      <ActiveProjectsPanel />

      {/* Two-column layout: Attention + Actions */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: Needs Attention */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-3 space-y-4"
        >
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider flex items-center gap-2">
            <Zap className="h-4 w-4 text-accent" />
            Needs Your Attention
          </h2>
          <Card className="border-border bg-card/60">
            <CardContent className="p-6 text-center">
              <Clock className="h-8 w-8 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                {hasData
                  ? "You're all caught up! No urgent items right now."
                  : "No urgent items right now. Run your first campaign or add contacts to get started."}
              </p>
              <div className="flex gap-2 justify-center mt-4">
                <Button size="sm" variant="outline" onClick={() => navigate("/contacts")} className="gap-1.5">
                  <Users className="h-3.5 w-3.5" /> Add Contacts
                </Button>
                <Button size="sm" onClick={() => navigate("/campaigns")} className="gap-1.5">
                  <Mail className="h-3.5 w-3.5" /> Start Campaign
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Right: Action Launcher */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="lg:col-span-2 space-y-4"
        >
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-primary" />
            Quick Actions
          </h2>
          <div className="space-y-2">
            {ACTION_PROMPTS.map((action) => (
              <button
                key={action.label}
                onClick={() => openChat(action.prompt)}
                className="w-full flex items-center gap-3 p-3 rounded-xl border border-border bg-card/60 hover:bg-secondary/40 hover:border-primary/20 transition-all group text-left"
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                  <action.icon className="w-4 h-4 text-primary" />
                </div>
                <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors flex-1">
                  {action.label}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-primary transition-colors" />
              </button>
            ))}
          </div>
        </motion.div>
      </div>

    </div>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
