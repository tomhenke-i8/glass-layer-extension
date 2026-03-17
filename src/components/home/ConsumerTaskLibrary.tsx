import { useState, useMemo, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, ArrowRight, ArrowLeft, X, Zap, Star, Clock,
  Plus, Bot, ChevronRight, Wand2,
  Smartphone, PhoneCall, MailPlus, Calculator,
  Share2, Lock, DollarSign, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getTasksForPersona, searchAllTasks, type UnifiedTask } from "@/lib/task-library";
import { resolveIcon } from "@/lib/task-icons";
import { useNavigate } from "react-router-dom";

// ── Superpower Discovery Cards ──
interface SuperpowerCard {
  id: string;
  icon: React.ElementType;
  accentColor: string;
  title: string;
  subtitle: string;
  description: string;
  cta: string;
  ctaPrompt: string;
  afterCategoryIndex: number;
}

const SUPERPOWER_CARDS: SuperpowerCard[] = [
  {
    id: "email", icon: MailPlus,
    accentColor: "from-blue-500/10 to-cyan-500/10 border-blue-500/20",
    title: "Your Agent Can Email", subtitle: "Give your agents their own email address",
    description: "Agents can send emails on your behalf — follow-ups, thank-you notes, reminders.",
    cta: "Set Up Agent Email",
    ctaPrompt: "I want to set up a custom email for my agents so they can send messages on my behalf",
    afterCategoryIndex: 1,
  },
  {
    id: "sms", icon: Smartphone,
    accentColor: "from-green-500/10 to-emerald-500/10 border-green-500/20",
    title: "Text Your Agent", subtitle: "Talk to your agent via SMS",
    description: "Send a text message to tell your agent what to do. It just works.",
    cta: "Enable SMS",
    ctaPrompt: "I want my agent to have a phone number so I can text it instructions",
    afterCategoryIndex: 3,
  },
  {
    id: "voice", icon: PhoneCall,
    accentColor: "from-purple-500/10 to-violet-500/10 border-purple-500/20",
    title: "Call Your Agent", subtitle: "Voice-powered AI that listens and acts",
    description: "Call your agent like calling a friend. Describe what you need and it gets to work.",
    cta: "Enable Voice",
    ctaPrompt: "I want to be able to call my agent by phone and give it voice instructions",
    afterCategoryIndex: 5,
  },
  {
    id: "app", icon: Calculator,
    accentColor: "from-orange-500/10 to-amber-500/10 border-orange-500/20",
    title: "Instant Custom Apps", subtitle: "Describe it. Glass builds it. You use it.",
    description: "Need a trip expense splitter? A chore chart? Just describe what you want and Glass creates a working mini-app in seconds.",
    cta: "Build Something",
    ctaPrompt: "I want to build a custom mini-app. Here's what I need:",
    afterCategoryIndex: 7,
  },
];

// ── Power-up badge renderer ──
const POWER_UP_META: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  email: { label: "Email", color: "bg-blue-500/10 text-blue-600 border-blue-500/20", icon: MailPlus },
  sms: { label: "SMS", color: "bg-green-500/10 text-green-600 border-green-500/20", icon: Smartphone },
  voice: { label: "Voice", color: "bg-purple-500/10 text-purple-600 border-purple-500/20", icon: PhoneCall },
  app: { label: "App", color: "bg-orange-500/10 text-orange-600 border-orange-500/20", icon: Calculator },
};

function PowerUpBadges({ powerUps }: { powerUps?: string[] }) {
  if (!powerUps || powerUps.length === 0) return null;
  return (
    <div className="flex gap-1 flex-wrap">
      {powerUps.map(p => {
        const meta = POWER_UP_META[p];
        if (!meta) return null;
        return (
          <span key={p} className={`inline-flex items-center gap-0.5 text-[9px] font-medium px-1.5 py-0.5 rounded-full border ${meta.color}`}>
            <meta.icon className="w-2.5 h-2.5" />
            {meta.label}
          </span>
        );
      })}
    </div>
  );
}

interface ConsumerTaskLibraryProps {
  onSelectTask: (prompt: string) => void;
}

export default function ConsumerTaskLibrary({ onSelectTask }: ConsumerTaskLibraryProps) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<UnifiedTask | null>(null);
  const [visibleCount, setVisibleCount] = useState(20);

  // Pull from unified library — personal persona view
  const allTasks = useMemo(() => getTasksForPersona("personal"), []);
  const allCategories = useMemo(() => Array.from(new Set(allTasks.map(t => t.category))), [allTasks]);

  const loadMore = useCallback(() => {
    setVisibleCount(prev => prev + 20);
  }, []);

  const filtered = useMemo(() => {
    if (search.trim()) {
      // Search across ALL personas (unified search)
      return searchAllTasks(search);
    }
    let tasks = allTasks;
    if (activeCategory) tasks = tasks.filter(t => t.category === activeCategory);
    return tasks;
  }, [search, activeCategory, allTasks]);

  const visibleFiltered = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  useEffect(() => { setVisibleCount(20); }, [search, activeCategory]);

  const grouped = useMemo(() => {
    if (activeCategory || search.trim()) return null;
    const map = new Map<string, UnifiedTask[]>();
    for (const t of allTasks) {
      const arr = map.get(t.category) || [];
      arr.push(t);
      map.set(t.category, arr);
    }
    return map;
  }, [allTasks, activeCategory, search]);

  // ── Task Detail View ──
  if (selectedTask) {
    const IconComp = resolveIcon(selectedTask.icon);
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={() => setSelectedTask(null)}>
          <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back to library
        </Button>

        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-accent/5 overflow-hidden">
          <div className="p-6 pb-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                <IconComp className="w-7 h-7 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-xl font-bold text-foreground">{selectedTask.label}</h2>
                  {selectedTask.popular && (
                    <Badge variant="secondary" className="text-[10px]">
                      <Star className="w-2.5 h-2.5 mr-0.5 fill-primary/50 text-primary" /> Popular
                    </Badge>
                  )}
                  {selectedTask.premium && (
                    <Badge className="text-[10px] bg-amber-500/15 text-amber-600 border-amber-500/30">
                      <Lock className="w-2.5 h-2.5 mr-0.5" /> Premium
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] text-muted-foreground">{selectedTask.category}</Badge>
                  <PowerUpBadges powerUps={selectedTask.powerUps} />
                </div>
              </div>
            </div>
          </div>

          <div className="px-6 pb-4">
            <p className="text-sm text-foreground/80 leading-relaxed">{selectedTask.description || selectedTask.prompt}</p>
          </div>

          {selectedTask.capabilities && selectedTask.capabilities.length > 0 && (
            <div className="px-6 pb-5">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">What this agent can do</h3>
              <div className="grid grid-cols-2 gap-2">
                {selectedTask.capabilities.map((cap, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-foreground/70">
                    <ChevronRight className="w-3 h-3 text-primary mt-0.5 shrink-0" />
                    <span>{cap}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedTask.powerUps && selectedTask.powerUps.length > 0 && (
            <div className="px-6 pb-5">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Power-up channels</h3>
              <div className="space-y-2">
                {selectedTask.powerUps.includes("email") && (
                  <div className="flex items-center gap-2 text-xs text-foreground/70 rounded-lg bg-blue-500/5 border border-blue-500/10 p-2">
                    <MailPlus className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <span><strong className="text-foreground">Email</strong> — This agent can send emails on your behalf</span>
                  </div>
                )}
                {selectedTask.powerUps.includes("sms") && (
                  <div className="flex items-center gap-2 text-xs text-foreground/70 rounded-lg bg-green-500/5 border border-green-500/10 p-2">
                    <Smartphone className="w-3.5 h-3.5 text-green-500 shrink-0" />
                    <span><strong className="text-foreground">SMS</strong> — Text your agent to give instructions</span>
                  </div>
                )}
                {selectedTask.powerUps.includes("voice") && (
                  <div className="flex items-center gap-2 text-xs text-foreground/70 rounded-lg bg-purple-500/5 border border-purple-500/10 p-2">
                    <PhoneCall className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                    <span><strong className="text-foreground">Voice</strong> — Call your agent and speak your instructions</span>
                  </div>
                )}
                {selectedTask.powerUps.includes("app") && (
                  <div className="flex items-center gap-2 text-xs text-foreground/70 rounded-lg bg-orange-500/5 border border-orange-500/10 p-2">
                    <Calculator className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <span><strong className="text-foreground">Instant App</strong> — Creates a working mini-app you can use and share</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="px-6 pb-5">
            <div className="rounded-xl bg-muted/50 border border-border p-3">
              <div className="flex items-start gap-2">
                <Wand2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Everything is customizable.</strong>{" "}
                  Once you activate this agent, you co-create the result together.
                </p>
              </div>
            </div>
          </div>

          <div className="px-6 pb-6">
            {selectedTask.premium ? (
              <Button size="lg" className="w-full gap-2 h-12 text-sm font-semibold bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600" onClick={() => navigate("/plans")}>
                <Lock className="w-4 h-4" />
                Upgrade to Unlock
              </Button>
            ) : (
              <Button size="lg" className="w-full gap-2 h-12 text-sm font-semibold" onClick={() => { navigate(`/task-workspace?task=${encodeURIComponent(selectedTask.prompt)}`); setSelectedTask(null); }}>
                <Bot className="w-4.5 h-4.5" />
                Activate Agent
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            )}
            <p className="text-[10px] text-muted-foreground text-center mt-2">
              {selectedTask.premium ? "Premium tasks require a paid plan." : "You'll co-create the result with AI — answer a few questions, preview, then launch."}
            </p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {activeCategory && (
            <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => setActiveCategory(null)}>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
          )}
          <h2 className="text-xl font-bold text-foreground">{activeCategory || "Task Library"}</h2>
          <Badge variant="secondary" className="text-xs">{filtered.length} tasks</Badge>
        </div>
      </div>

      {/* Search — searches ALL personas */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search all tasks... e.g. 'birthday', 'budget', 'LinkedIn'"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9 h-10"
        />
        {search && (
          <Button variant="ghost" size="sm" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0" onClick={() => setSearch("")}>
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {/* Category pills */}
      {!activeCategory && !search.trim() && (
        <div className="flex flex-wrap gap-2">
          {allCategories.map(cat => {
            const count = allTasks.filter(t => t.category === cat).length;
            return (
              <Button key={cat} variant="outline" size="sm" className="text-xs gap-1.5 hover:border-primary/40 hover:bg-primary/5" onClick={() => setActiveCategory(cat)}>
                {cat}
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-0.5">{count}</Badge>
              </Button>
            );
          })}
        </div>
      )}

      {/* Task grid */}
      <ScrollArea className="max-h-[60vh]">
        {grouped ? (
          <div className="space-y-8">
            {Array.from(grouped.entries()).map(([category, tasks], catIndex) => (
              <div key={category}>
                <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-foreground">{category}</h3>
                    <Button variant="ghost" size="sm" className="text-xs text-muted-foreground h-6" onClick={() => setActiveCategory(category)}>
                      See all {tasks.length} <ArrowRight className="w-3 h-3 ml-1" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {tasks.slice(0, 4).map(task => (
                      <TaskCard key={task.id} task={task} onClick={() => setSelectedTask(task)} />
                    ))}
                  </div>
                </motion.section>

                {SUPERPOWER_CARDS.filter(s => s.afterCategoryIndex === catIndex).map(card => (
                  <SuperpowerBanner key={card.id} card={card} onAction={onSelectTask} />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              <AnimatePresence>
                {visibleFiltered.map(task => (
                  <motion.div key={task.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} layout>
                    <TaskCard task={task} onClick={() => setSelectedTask(task)} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            {visibleCount < filtered.length && (
              <div className="flex justify-center mt-4">
                <Button variant="outline" size="sm" className="text-xs gap-1.5" onClick={loadMore}>
                  Show more ({filtered.length - visibleCount} remaining)
                  <ArrowRight className="w-3 h-3" />
                </Button>
              </div>
            )}
          </>
        )}

        {filtered.length === 0 && (
          <div className="text-center py-12">
            <Search className="h-8 w-8 mx-auto mb-3 text-muted-foreground opacity-40" />
            <p className="text-sm text-muted-foreground">No tasks match "{search}"</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">Try different keywords or browse categories</p>
            <Button variant="default" size="sm" className="gap-2" onClick={() => onSelectTask(`Help me with: ${search}`)}>
              <Plus className="w-3.5 h-3.5" />
              Create a custom task for "{search}"
            </Button>
          </div>
        )}

        {/* CTA: Create your own + Sell your own */}
        {filtered.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-8 pt-6 border-t border-border">
            <div className="text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-muted/50 border border-border px-4 py-2 mb-3">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="text-sm text-foreground font-medium">Not seeing what you need?</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                Describe what you're trying to do and Glass will create a custom agent for you.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                <Button variant="outline" size="sm" className="gap-2 border-primary/30 hover:bg-primary/5" onClick={() => onSelectTask("I want to create a custom task. Here's what I need help with:")}>
                  <Plus className="w-3.5 h-3.5" />
                  Create Your Own Task
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 text-xs border-amber-500/30 text-amber-600 hover:bg-amber-500/5"
                  onClick={() => onSelectTask("I built a custom agent task and I want to sell it on the Glass marketplace. Help me publish and price it.")}
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  Sell Your Own Task
                </Button>
                <Button variant="ghost" size="sm" className="gap-2 text-xs text-muted-foreground" onClick={() => onSelectTask("I built a custom agent and I want to share it with the Glass community. Help me publish it.")}>
                  <Share2 className="w-3.5 h-3.5" />
                  Share one you've built
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </ScrollArea>
    </div>
  );
}

// ── Superpower Discovery Banner ──
function SuperpowerBanner({ card, onAction }: { card: SuperpowerCard; onAction: (prompt: string) => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className={`my-6 rounded-2xl border bg-gradient-to-r ${card.accentColor} p-4 sm:p-5`}>
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-background/80 border border-border flex items-center justify-center shrink-0">
          <card.icon className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <h4 className="text-sm font-bold text-foreground">{card.title}</h4>
            <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
              <Zap className="w-2 h-2 mr-0.5" /> Power-Up
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mb-2">{card.subtitle}</p>
          <p className="text-xs text-foreground/70 leading-relaxed mb-3">{card.description}</p>
          <Button size="sm" variant="outline" className="text-xs h-7 gap-1.5 bg-background/50 hover:bg-background" onClick={() => onAction(card.ctaPrompt)}>
            {card.cta}
            <ArrowRight className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ── Task Card ──
function TaskCard({ task, onClick }: { task: UnifiedTask; onClick: () => void }) {
  const IconComp = resolveIcon(task.icon);
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 p-3 rounded-xl border border-border bg-card hover:bg-secondary/50 hover:border-primary/20 transition-all group text-center relative"
    >
      {task.popular && (
        <div className="absolute top-1.5 right-1.5">
          <Star className="h-3 w-3 text-primary fill-primary/30" />
        </div>
      )}
      {task.premium && (
        <div className="absolute top-1.5 left-1.5">
          <Lock className="h-3 w-3 text-amber-500" />
        </div>
      )}
      <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
        <IconComp className="w-4.5 h-4.5 text-primary" />
      </div>
      <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors leading-tight">
        {task.label}
      </span>
      {task.powerUps && task.powerUps.length > 0 && (
        <div className="flex gap-0.5 mt-0.5">
          {task.powerUps.slice(0, 3).map(p => {
            const meta = POWER_UP_META[p];
            if (!meta) return null;
            return <meta.icon key={p} className="w-2.5 h-2.5 text-muted-foreground/50" />;
          })}
        </div>
      )}
    </button>
  );
}
