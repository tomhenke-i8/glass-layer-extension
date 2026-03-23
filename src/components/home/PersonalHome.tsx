import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart, Users, Calendar, ShoppingCart, Mail, Phone,
  Gift, Plane, DollarSign, Sparkles,
  Search, ArrowRight, Star, Clock, Zap, MessageCircle,
  BookOpen, Home as HomeIcon, Car, Stethoscope, Globe,
  Camera, Rocket, Share2, Link2, PartyPopper, Library,
  Film, Layers, Briefcase, Terminal, Paperclip, Pin, PinOff,
  ChevronDown, ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ContextualNudge from "@/components/ContextualNudge";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import InlineChatSheet from "@/components/InlineChatSheet";
import { useGlobalChat } from "@/contexts/GlobalChatContext";
import ConsumerTaskLibrary from "@/components/home/ConsumerTaskLibrary";
import CoCreationFlow, { CO_CREATION_TEMPLATES, type CoCreationPreview } from "@/components/home/CoCreationFlow";
import CoCreateHub from "@/components/home/CoCreateHub";
import CreationStudioOverlay from "@/components/creation/CreationStudioOverlay";
import StreakTracker from "@/components/StreakTracker";
import { useIsBrowsing } from "@/components/BrowsableRoute";
import ActivationPrompt from "@/components/ActivationPrompt";
import { usePinnedTasks, type PinnedTask } from "@/hooks/usePinnedTasks";

interface DiscoveryCard {
  icon: React.ElementType;
  title: string;
  description: string;
  action: string;
  gradient: string;
}

interface FlagshipTask {
  icon: React.ElementType;
  iconName: string;
  title: string;
  description: string;
  action: string;
  tag: string;
  gradient: string;
  coCreationTemplateId?: string;
  workspaceTaskKey?: string;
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
const FLAGSHIP_AGENT_TASKS: FlagshipTask[] = [
  {
    icon: Sparkles, iconName: "Sparkles",
    title: "Create a New Task",
    description: "Describe what you need done and Glass will build an agent task with steps you can edit and run.",
    action: "I want to create a custom task. Here's what I need help with:",
    tag: "Start Here",
    gradient: "from-primary/30 to-accent/20",
  },
  {
    icon: Share2, iconName: "Share2",
    title: "Share Something",
    description: "Create a shareable page in seconds — reunion invites, event RSVPs, photo albums, team updates.",
    action: "Create a shareable page for something I want to share with people",
    tag: "Agent Task",
    gradient: "from-primary/25 to-accent/15",
    workspaceTaskKey: "share-something",
    coCreationTemplateId: "announcement",
  },
  {
    icon: PartyPopper, iconName: "PartyPopper",
    title: "Plan an Event",
    description: "Birthday party, family reunion, dinner party — Glass handles the guest list, invites, and RSVP tracking.",
    action: "Help me plan an event with invitations and RSVP tracking",
    tag: "Agent Task",
    gradient: "from-primary/15 to-primary/5",
    coCreationTemplateId: "event",
  },
  {
    icon: Camera, iconName: "Camera",
    title: "Photo Album",
    description: "Create a shareable photo gallery for any occasion. Upload, arrange, share a link.",
    action: "Create a photo album page I can share with family and friends",
    tag: "Agent Task",
    gradient: "from-primary/20 to-success/10",
    coCreationTemplateId: "gallery",
  },
  {
    icon: Search, iconName: "Search",
    title: "Research Something",
    description: "Get a comprehensive research report on any topic — with sources, summaries, and key takeaways.",
    action: "Research a topic for me and create a comprehensive report with sources",
    tag: "Agent Task",
    gradient: "from-primary/20 to-destructive/10",
  },
];

export default function PersonalHome({ displayName }: { displayName?: string }) {
  const navigate = useNavigate();
  const isBrowsing = useIsBrowsing();
  const { pinnedTasks, pinTask, unpinTask, isPinned } = usePinnedTasks();
  const [showAllPinned, setShowAllPinned] = useState(false);
  const [showActivation, setShowActivation] = useState(false);
  const [activationFeature, setActivationFeature] = useState("this feature");
  const [searchQuery, setSearchQuery] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInitialQuery, setChatInitialQuery] = useState("");
  const [showLibrary, setShowLibrary] = useState(false);
  const [coCreationTemplate, setCoCreationTemplate] = useState<typeof CO_CREATION_TEMPLATES[number] | null>(null);

  const requireAuth = (feature: string, action: () => void) => {
    if (isBrowsing) {
      setActivationFeature(feature);
      setShowActivation(true);
    } else {
      action();
    }
  };

  const openChat = (query: string) => {
    if (query.startsWith("/")) {
      navigate(query);
      return;
    }
    setChatInitialQuery(query);
    setChatOpen(true);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      requireAuth("chat", () => {
        openChat(searchQuery.trim());
        setSearchQuery("");
      });
    }
  };

  const handleFlagshipClick = (task: FlagshipTask) => {
    requireAuth("agent tasks", () => {
      if (task.workspaceTaskKey) {
        navigate(`/task-workspace?task=${encodeURIComponent(task.workspaceTaskKey)}`);
        return;
      }
      if (task.coCreationTemplateId) {
        const template = CO_CREATION_TEMPLATES.find(t => t.id === task.coCreationTemplateId);
        if (template) {
          setCoCreationTemplate(template);
          return;
        }
      }
      // Default: open in Task Workspace
      navigate(`/task-workspace?task=${encodeURIComponent(task.action)}`);
    });
  };

  const handleCoCreationComplete = (preview: CoCreationPreview, answers: Record<string, string>) => {
    // Launch the result into the chat with full context
    const prompt = `I just designed a "${preview.title}" (${preview.subtitle}) page using the co-creation flow. Here are my answers: ${JSON.stringify(answers)}. Please create this shareable page for me with the style "${preview.style}" and colors "${preview.suggestedColors}".`;
    setCoCreationTemplate(null);
    openChat(prompt);
  };

  // If co-creation flow is active, show it
  if (coCreationTemplate) {
    return (
      <div className="max-w-6xl mx-auto py-4 px-4">
        <CreationStudioOverlay
          title={coCreationTemplate.name}
          artifactType="page"
          onClose={() => setCoCreationTemplate(null)}
          onPublish={(sections) => {
            const prompt = `I just designed a "${coCreationTemplate.name}" page with ${sections.length} sections. Please generate this.`;
            setCoCreationTemplate(null);
            openChat(prompt);
          }}
        />
      </div>
    );
  }

  // If full library is showing
  if (showLibrary) {
    return (
      <div className="max-w-4xl mx-auto py-4 px-4">
        <div className="mb-4">
          <Button variant="ghost" size="sm" onClick={() => setShowLibrary(false)} className="text-xs text-muted-foreground">
            ← Back to Home
          </Button>
        </div>
        <ConsumerTaskLibrary onSelectTask={openChat} />
        <InlineChatSheet
          isOpen={chatOpen}
          onClose={() => setChatOpen(false)}
          initialQuery={chatInitialQuery}
        />
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-slide-up max-w-4xl mx-auto">
      <ActivationPrompt open={showActivation} onClose={() => setShowActivation(false)} feature={activationFeature} />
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
          className="h-14 rounded-2xl border-border bg-card pl-12 pr-24 text-base placeholder:text-muted-foreground/60 focus-visible:ring-primary"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
          <button
            type="button"
            onClick={() => document.getElementById("personal-file-input")?.click()}
            className="p-1.5 text-muted-foreground hover:text-primary transition-colors rounded-lg"
            title="Attach files"
          >
            <Paperclip className="h-5 w-5" />
          </button>
          <button
            type="submit"
            className="p-1.5 text-muted-foreground hover:text-primary transition-colors rounded-lg disabled:opacity-40"
            disabled={!searchQuery.trim()}
            title="Search"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
        <input
          id="personal-file-input"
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

      <ContextualNudge surface="dashboard-personal" trigger="idle_feature" className="max-w-xl mx-auto" />
      <ContextualNudge surface="contacts-personal" trigger="empty_state" className="max-w-xl mx-auto" />


      {/* Quick Actions — pinned or defaults */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <div className="flex items-center gap-2 mb-4">
          <Rocket className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">
            {pinnedTasks.length > 0 ? "My Quick Actions" : "Quick Actions"}
          </h2>
          {pinnedTasks.length > 0 && (
            <Badge variant="outline" className="text-[10px] ml-1">
              <Pin className="w-2.5 h-2.5 mr-1" /> {pinnedTasks.length} pinned
            </Badge>
          )}
          <span className="text-xs text-muted-foreground ml-auto">Guided by Glass</span>
        </div>

        {/* Pinned tasks (if any) */}
        {pinnedTasks.length > 0 ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(showAllPinned ? pinnedTasks : pinnedTasks.slice(0, 4)).map((pin, i) => (
                <PinnedTaskCard
                  key={pin.id}
                  pin={pin}
                  index={i}
                  onUnpin={() => unpinTask.mutate(pin.task_key)}
                  onClick={() => requireAuth("agent tasks", () => {
                    if (pin.task_action.startsWith("/")) {
                      navigate(pin.task_action);
                    } else {
                      navigate(`/task-workspace?task=${encodeURIComponent(pin.task_action)}`);
                    }
                  })}
                />
              ))}
            </div>
            {pinnedTasks.length > 4 && (
              <button
                onClick={() => setShowAllPinned(!showAllPinned)}
                className="mt-3 mx-auto flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors"
              >
                {showAllPinned ? (
                  <>Show less <ChevronUp className="w-3 h-3" /></>
                ) : (
                  <>Show all {pinnedTasks.length} pinned <ChevronDown className="w-3 h-3" /></>
                )}
              </button>
            )}
            {/* Still show defaults collapsed */}
            <details className="mt-4 group">
              <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors flex items-center gap-1">
                <ChevronDown className="w-3 h-3 group-open:rotate-180 transition-transform" />
                Default quick actions
              </summary>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-3">
                {FLAGSHIP_AGENT_TASKS.map((task, i) => (
                  <FlagshipCard
                    key={task.title}
                    task={task}
                    index={i}
                    onClick={() => handleFlagshipClick(task)}
                    onPin={() => pinTask.mutate({
                      task_key: task.title.toLowerCase().replace(/\s+/g, "-"),
                      task_title: task.title,
                      task_description: task.description,
                      task_icon: task.iconName,
                      task_action: task.workspaceTaskKey
                        ? `/task-workspace?task=${encodeURIComponent(task.workspaceTaskKey)}`
                        : task.action,
                      task_tag: task.tag,
                    })}
                    isPinned={isPinned(task.title.toLowerCase().replace(/\s+/g, "-"))}
                    onUnpin={() => unpinTask.mutate(task.title.toLowerCase().replace(/\s+/g, "-"))}
                  />
                ))}
              </div>
            </details>
          </>
        ) : (
          /* Default: show flagship tasks with pin option */
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FLAGSHIP_AGENT_TASKS.map((task, i) => (
              <FlagshipCard
                key={task.title}
                task={task}
                index={i}
                onClick={() => handleFlagshipClick(task)}
                onPin={() => pinTask.mutate({
                  task_key: task.title.toLowerCase().replace(/\s+/g, "-"),
                  task_title: task.title,
                  task_description: task.description,
                  task_icon: task.iconName,
                  task_action: task.workspaceTaskKey
                    ? `/task-workspace?task=${encodeURIComponent(task.workspaceTaskKey)}`
                    : task.action,
                  task_tag: task.tag,
                })}
                isPinned={isPinned(task.title.toLowerCase().replace(/\s+/g, "-"))}
                onUnpin={() => unpinTask.mutate(task.title.toLowerCase().replace(/\s+/g, "-"))}
              />
            ))}
          </div>
        )}
      </motion.section>

      {/* CoCreate Hub — AI Creative Tools */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
      >
        <CoCreateHub onLaunch={openChat} />
      </motion.div>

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
              onClick={() => requireAuth("tasks", () => navigate(`/task-workspace?task=${encodeURIComponent(card.action)}`))}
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

      {/* Browse Full Library CTA */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
      >
        <button
          onClick={() => setShowLibrary(true)}
          className="w-full p-6 rounded-2xl border border-dashed border-border hover:border-primary/30 bg-gradient-to-br from-primary/5 to-transparent transition-all group text-center"
        >
          <Library className="w-8 h-8 text-primary mx-auto mb-3" />
          <h3 className="font-semibold text-foreground mb-1">Browse the Full Task Library</h3>
          <p className="text-xs text-muted-foreground mb-2">
            120+ pre-built tasks across announcements, events, planning, health, money, and more
          </p>
          <span className="text-xs text-primary flex items-center justify-center gap-1 group-hover:gap-2 transition-all">
            Explore all tasks <ArrowRight className="w-3 h-3" />
          </span>
        </button>
      </motion.section>

      {/* Explore Modes — discover Professional & OpenClaw */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <div className="rounded-2xl border border-border/60 bg-card/50 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Explore other modes</span>
            </div>
            <span className="text-[10px] text-muted-foreground/60">Same engine, different view</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => navigate("/settings")}
              className="group flex items-start gap-3 rounded-xl border border-border/40 bg-background/50 p-3.5 text-left hover:border-primary/30 hover:bg-primary/5 transition-all"
            >
              <div className="rounded-lg bg-primary/10 p-2 shrink-0">
                <Briefcase className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Professional</p>
                <p className="text-xs text-muted-foreground mt-0.5">Pipeline, outreach, scheduling — mission control for deals</p>
              </div>
            </button>
            <button
              onClick={() => navigate("/settings")}
              className="group flex items-start gap-3 rounded-xl border border-destructive/20 bg-background/50 p-3.5 text-left hover:border-destructive/40 hover:bg-destructive/5 transition-all"
            >
              <div className="rounded-lg bg-destructive/10 p-2 shrink-0">
                <Terminal className="w-4 h-4 text-destructive" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">OpenClaw Mode</p>
                <p className="text-xs text-destructive/80 mt-0.5">Raw engine, no abstraction — see everything under the hood</p>
              </div>
            </button>
          </div>
        </div>
      </motion.section>

      {/* Quick stats row */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.55 }}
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

// ─── Icon resolver for pinned tasks ────────────────────────────────
const ICON_MAP: Record<string, React.ElementType> = {
  Share2, PartyPopper, Camera, Search, Phone, Calendar, Mail,
  Heart, Gift, Plane, Sparkles, Star, BookOpen, Globe, Rocket,
  Film, ShoppingCart, Zap, Pin,
};

function resolveIcon(name: string): React.ElementType {
  return ICON_MAP[name] || Zap;
}

// ─── Pinned Task Card ──────────────────────────────────────────────
function PinnedTaskCard({
  pin, index, onUnpin, onClick,
}: {
  pin: PinnedTask;
  index: number;
  onUnpin: () => void;
  onClick: () => void;
}) {
  const Icon = resolveIcon(pin.task_icon);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 + index * 0.08 }}
      className="relative text-left p-5 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/15 to-primary/5 hover:border-primary/40 transition-all group overflow-hidden"
    >
      <button
        onClick={(e) => { e.stopPropagation(); onUnpin(); }}
        className="absolute top-2 right-2 p-1 rounded-lg opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
        title="Unpin"
      >
        <PinOff className="w-3.5 h-3.5" />
      </button>
      <button onClick={onClick} className="w-full text-left">
        <div className="absolute top-3 right-10">
          <Badge variant="outline" className="text-[10px] px-2 py-0 border-primary/30 text-primary">
            <Pin className="w-2.5 h-2.5 mr-1" />
            {pin.task_tag}
          </Badge>
        </div>
        <Icon className="w-8 h-8 text-primary mb-3" />
        <h3 className="font-semibold text-foreground text-sm mb-1">{pin.task_title}</h3>
        {pin.task_description && (
          <p className="text-xs text-muted-foreground mb-3 leading-relaxed">{pin.task_description}</p>
        )}
        <span className="text-xs text-primary flex items-center gap-1 group-hover:gap-2 transition-all">
          Get started <ArrowRight className="w-3 h-3" />
        </span>
      </button>
    </motion.div>
  );
}

// ─── Flagship Card (with pin button) ──────────────────────────────
function FlagshipCard({
  task, index, onClick, onPin, isPinned, onUnpin,
}: {
  task: FlagshipTask;
  index: number;
  onClick: () => void;
  onPin: () => void;
  isPinned: boolean;
  onUnpin: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 + index * 0.08 }}
      className={`relative text-left p-5 rounded-2xl border border-border bg-gradient-to-br ${task.gradient} hover:border-primary/40 transition-all group overflow-hidden`}
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          isPinned ? onUnpin() : onPin();
        }}
        className="absolute top-2 right-2 p-1 rounded-lg opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
        title={isPinned ? "Unpin" : "Pin to Quick Actions"}
      >
        {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
      </button>
      <button onClick={onClick} className="w-full text-left">
        <div className="absolute top-3 right-10">
          <Badge variant="default" className="text-[10px] px-2 py-0">
            <Zap className="w-2.5 h-2.5 mr-1" />
            {task.tag}
          </Badge>
        </div>
        <task.icon className="w-8 h-8 text-primary mb-3" />
        <h3 className="font-semibold text-foreground text-sm mb-1">{task.title}</h3>
        <p className="text-xs text-muted-foreground mb-3 leading-relaxed">{task.description}</p>
        <span className="text-xs text-primary flex items-center gap-1 group-hover:gap-2 transition-all">
          Get started <ArrowRight className="w-3 h-3" />
        </span>
      </button>
    </motion.div>
  );
}
