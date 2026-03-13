import { useState } from "react";
import { motion } from "framer-motion";
import {
  Heart, Users, Calendar, ShoppingCart, Mail, Phone,
  Gift, Plane, DollarSign, Sparkles,
  Search, ArrowRight, Star, Clock, Zap, MessageCircle,
  BookOpen, Home as HomeIcon, Car, Stethoscope, Globe,
  Camera, Rocket, Share2, Link2, PartyPopper
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import InlineChatSheet from "@/components/InlineChatSheet";

interface DiscoveryCard {
  icon: React.ElementType;
  title: string;
  description: string;
  action: string;
  gradient: string;
}

const SUGGESTED_FOR_YOU: DiscoveryCard[] = [
  {
    icon: Phone,
    title: "Call someone you've been meaning to",
    description: "Glass remembers who you haven't talked to in a while",
    action: "See who to reach out to",
    gradient: "from-primary/20 to-primary/5",
  },
  {
    icon: Calendar,
    title: "Plan your week",
    description: "Block time for what matters before the week runs you",
    action: "Start planning",
    gradient: "from-primary/15 to-accent/10",
  },
  {
    icon: Mail,
    title: "Catch up on messages",
    description: "Draft replies to people waiting on you",
    action: "Draft replies",
    gradient: "from-primary/20 to-destructive/10",
  },
];

// Flagship AGENT TASKS — pre-configured but run through the same agent engine
const FLAGSHIP_AGENT_TASKS = [
  {
    icon: Share2,
    title: "Share Something",
    description: "Create a shareable page in seconds — reunion invites, event RSVPs, photo albums, team updates. Send a link, done.",
    action: "Create a shareable page for something I want to share with people",
    tag: "Agent Task",
    gradient: "from-primary/25 to-accent/15",
  },
  {
    icon: Calendar,
    title: "Family Calendar",
    description: "A shared calendar for everyone. Syncs to video meetings. Birthdays auto-added. No more 'I forgot.'",
    action: "Set up a shared family calendar with birthday tracking and video meeting links",
    tag: "Coming Soon",
    gradient: "from-primary/20 to-success/10",
  },
  {
    icon: PartyPopper,
    title: "Plan an Event",
    description: "Birthday party, family reunion, dinner party — Glass handles the guest list, invites, and RSVP tracking.",
    action: "Help me plan an event with invitations and RSVP tracking",
    tag: "Agent Task",
    gradient: "from-primary/15 to-primary/5",
  },
];

const THINGS_GLASS_CAN_DO: { category: string; items: { icon: React.ElementType; label: string; prompt: string }[] }[] = [
  {
    category: "Stay in Touch",
    items: [
      { icon: Heart, label: "Remember birthdays & anniversaries", prompt: "Help me track important dates for my friends and family" },
      { icon: MessageCircle, label: "Draft a thoughtful message", prompt: "Help me write a message to someone I care about" },
      { icon: Gift, label: "Find the perfect gift", prompt: "Help me find a gift for someone special" },
      { icon: Users, label: "Plan a get-together", prompt: "Help me plan a gathering with friends" },
    ],
  },
  {
    category: "Save Me Time",
    items: [
      { icon: ShoppingCart, label: "Build a grocery list", prompt: "Help me create a grocery list for the week" },
      { icon: DollarSign, label: "Find a better deal", prompt: "Help me find a better price on something I'm buying" },
      { icon: Car, label: "Book a service appointment", prompt: "Help me schedule a car service or repair" },
      { icon: Stethoscope, label: "Prep for a doctor visit", prompt: "Help me prepare questions for my doctor appointment" },
    ],
  },
  {
    category: "Life Admin",
    items: [
      { icon: HomeIcon, label: "Handle a bill or renewal", prompt: "Help me manage a bill or subscription renewal" },
      { icon: BookOpen, label: "Research something", prompt: "Help me research a topic I'm curious about" },
      { icon: Plane, label: "Plan a trip", prompt: "Help me plan an upcoming trip" },
      { icon: Star, label: "Set a personal goal", prompt: "Help me define and track a personal goal" },
    ],
  },
];

export default function PersonalHome({ displayName }: { displayName?: string }) {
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
    <div className="space-y-10 animate-slide-up max-w-4xl mx-auto">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-4 pt-4"
      >
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
          Hey{displayName ? `, ${displayName}` : ""}{" "}
          <span className="inline-block animate-pulse">👋</span>
        </h1>
        <p className="text-muted-foreground text-lg">
          What can Glass help you with today?
        </p>
      </motion.div>

      {/* Search */}
      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        onSubmit={handleSearch}
        className="relative max-w-xl mx-auto"
      >
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="What do you need help with today?"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-14 rounded-2xl border-border bg-card pl-12 pr-4 text-base placeholder:text-muted-foreground/60 focus-visible:ring-primary"
        />
      </motion.form>

      {/* Flagship Agent Tasks */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <div className="flex items-center gap-2 mb-4">
          <Rocket className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">One-Click Agent Tasks</h2>
          <span className="text-xs text-muted-foreground ml-auto">Powered by Glass Agent</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {FLAGSHIP_AGENT_TASKS.map((task, i) => (
            <motion.button
              key={task.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.08 }}
              onClick={() => openChat(task.action)}
              className={`relative text-left p-5 rounded-2xl border border-border bg-gradient-to-br ${task.gradient} hover:border-primary/40 transition-all group overflow-hidden`}
            >
              <div className="absolute top-3 right-3">
                <Badge variant={task.tag === "Agent Task" ? "default" : "secondary"} className="text-[10px] px-2 py-0">
                  <Zap className="w-2.5 h-2.5 mr-1" />
                  {task.tag}
                </Badge>
              </div>
              <task.icon className="w-8 h-8 text-primary mb-3" />
              <h3 className="font-semibold text-foreground text-sm mb-1">
                {task.title}
              </h3>
              <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                {task.description}
              </p>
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

      {/* Suggested for You row */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Suggested for You</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {SUGGESTED_FOR_YOU.map((card, i) => (
            <motion.button
              key={card.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 + i * 0.08 }}
              onClick={() => openChat(card.action)}
              className={`text-left p-5 rounded-2xl border border-border bg-gradient-to-br ${card.gradient} hover:border-primary/30 transition-all group`}
            >
              <card.icon className="w-8 h-8 text-primary mb-3" />
              <h3 className="font-semibold text-foreground text-sm mb-1">{card.title}</h3>
              <p className="text-xs text-muted-foreground mb-3">{card.description}</p>
              <span className="text-xs text-primary flex items-center gap-1 group-hover:gap-2 transition-all">
                {card.action} <ArrowRight className="w-3 h-3" />
              </span>
            </motion.button>
          ))}
        </div>
      </motion.section>

      {/* Things Glass Can Do */}
      {THINGS_GLASS_CAN_DO.map((section, si) => (
        <motion.section
          key={section.category}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 + si * 0.1 }}
        >
          <h2 className="text-lg font-semibold text-foreground mb-4">{section.category}</h2>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            {section.items.map((item) => (
              <button
                key={item.label}
                onClick={() => openChat(item.prompt)}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border bg-card hover:bg-secondary/50 hover:border-primary/20 transition-all group text-center"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <item.icon className="w-5 h-5 text-primary" />
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors leading-tight">
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </motion.section>
      ))}

      {/* Quick stats row */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
        className="flex items-center justify-center gap-6 py-6 border-t border-border text-center"
      >
        {[
          { icon: Clock, label: "Pick up where you left off", action: () => navigate("/sessions") },
          { icon: Zap, label: "Recent activity", action: () => navigate("/sessions") },
          { icon: Star, label: "Your achievements", action: () => navigate("/achievements") },
        ].map((item) => (
          <button
            key={item.label}
            onClick={item.action}
            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <item.icon className="w-4 h-4" />
            {item.label}
          </button>
        ))}
      </motion.div>

      <InlineChatSheet
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        initialQuery={chatInitialQuery}
      />
    </div>
  );
}
