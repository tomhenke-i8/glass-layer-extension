import { useState } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp, Users, Mail, Calendar, Target, ArrowRight,
  BarChart3, Clock, Briefcase, Search, MessageCircle,
  FileText, Sparkles, Phone, DollarSign, Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import InlineChatSheet from "@/components/InlineChatSheet";

const KPI_CARDS = [
  { label: "Pipeline", value: "$0", sub: "0 active deals", icon: DollarSign, color: "text-emerald-400" },
  { label: "This Week", value: "0", sub: "meetings scheduled", icon: Calendar, color: "text-blue-400" },
  { label: "Outreach", value: "0", sub: "emails sent", icon: Mail, color: "text-amber-400" },
  { label: "Contacts", value: "0", sub: "in your CRM", icon: Users, color: "text-violet-400" },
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

export default function ProfessionalHome({ displayName }: { displayName?: string }) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInitialQuery, setChatInitialQuery] = useState("");

  const openChat = (query: string) => {
    setChatInitialQuery(query);
    setChatOpen(true);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      openChat(searchQuery.trim());
      setSearchQuery("");
    }
  };

  return (
    <div className="space-y-8 animate-slide-up max-w-5xl mx-auto">
      {/* Header — editorial, restrained */}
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
            <Button
              key={q.label}
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => navigate(q.to)}
            >
              <q.icon className="h-3.5 w-3.5" />
              {q.label}
            </Button>
          ))}
        </div>
      </motion.div>

      {/* KPI Strip */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
      >
        {KPI_CARDS.map((kpi, i) => (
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
      </motion.div>

      {/* Search — professional tone */}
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
          className="h-12 rounded-xl border-border bg-card pl-12 pr-4 text-sm placeholder:text-muted-foreground/60 focus-visible:ring-blue-500/50"
        />
      </motion.form>

      {/* Two-column layout: Attention + Actions */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: Needs Attention (3 cols) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-3 space-y-4"
        >
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-400" />
            Needs Your Attention
          </h2>

          {/* Empty state */}
          <Card className="border-border bg-card/60">
            <CardContent className="p-6 text-center">
              <Clock className="h-8 w-8 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                No urgent items right now. Run your first campaign or add contacts to get started.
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

        {/* Right: Action Launcher (2 cols) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="lg:col-span-2 space-y-4"
        >
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-blue-400" />
            Quick Actions
          </h2>
          <div className="space-y-2">
            {ACTION_PROMPTS.map((action) => (
              <button
                key={action.label}
                onClick={() => openChat(action.prompt)}
                className="w-full flex items-center gap-3 p-3 rounded-xl border border-border bg-card/60 hover:bg-secondary/40 hover:border-blue-500/20 transition-all group text-left"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0 group-hover:bg-blue-500/20 transition-colors">
                  <action.icon className="w-4 h-4 text-blue-400" />
                </div>
                <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors flex-1">
                  {action.label}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-blue-400 transition-colors" />
              </button>
            ))}
          </div>
        </motion.div>
      </div>

      <InlineChatSheet
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        initialQuery={chatInitialQuery}
      />
    </div>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
