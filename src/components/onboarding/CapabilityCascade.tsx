/**
 * Capability Cascade — "Oh it does THAT too?" moments
 * 
 * Shows contextual feature reveals mid-flow based on what the user
 * just accomplished. Triggers after key actions to surface depth.
 */
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, X, ArrowRight, Zap, Brain, Globe, Film, 
  BarChart3, Mail, Users, Shield, Wand2, Phone, Bell,
  CalendarDays, MessageCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface CascadeReveal {
  id: string;
  trigger: string;
  icon: React.ElementType;
  title: string;
  description: string;
  cta: string;
  route: string;
  gradient: string;
}

const REVEALS: CascadeReveal[] = [
  {
    id: "agent-after-chat",
    trigger: "first_chat",
    icon: Brain,
    title: "Want Glass to do it for you?",
    description: "Glass AI can execute multi-step tasks autonomously — send emails, research leads, fill forms. You approve every action.",
    cta: "Try the Agent",
    route: "/agent",
    gradient: "from-primary/20 to-accent/10",
  },
  {
    id: "cocreate-after-agent",
    trigger: "first_agent_run",
    icon: Wand2,
    title: "Create shareable pages in 60 seconds",
    description: "Turn any idea into a beautiful micro-site — announcements, events, galleries, videos. Share the link with anyone.",
    cta: "Start Creating",
    route: "/chat?create=true",
    gradient: "from-accent/20 to-primary/10",
  },
  {
    id: "crm-after-create",
    trigger: "first_creation",
    icon: Users,
    title: "Built-in CRM & outreach",
    description: "Manage contacts, track deals, run email campaigns — all agent-assisted. No separate tool needed.",
    cta: "See CRM",
    route: "/contacts",
    gradient: "from-primary/15 to-muted/20",
  },
  {
    id: "campaigns-after-crm",
    trigger: "first_contact",
    icon: Mail,
    title: "AI-powered email campaigns",
    description: "Glass can research prospects, draft personalized sequences, and warm mailboxes automatically.",
    cta: "Launch Campaign",
    route: "/campaigns",
    gradient: "from-accent/15 to-primary/10",
  },
  {
    id: "reports-after-session",
    trigger: "first_session",
    icon: BarChart3,
    title: "Daily AI reports on your activity",
    description: "Glass synthesizes your browsing patterns into actionable insights and suggests automations.",
    cta: "View Reports",
    route: "/reports",
    gradient: "from-primary/20 to-accent/5",
  },
  {
    id: "marketplace-after-workflow",
    trigger: "first_workflow",
    icon: Globe,
    title: "Browse the task marketplace",
    description: "Discover what others are automating. Install pre-built agents or publish your own.",
    cta: "Explore Marketplace",
    route: "/marketplace",
    gradient: "from-accent/20 to-primary/5",
  },
  {
    id: "video-after-microsite",
    trigger: "first_microsite",
    icon: Film,
    title: "Create videos with AI too",
    description: "Glass can generate short videos — explainers, announcements, social clips — from a simple storyboard.",
    cta: "Try Video Creator",
    route: "/chat?create=video",
    gradient: "from-primary/15 to-accent/15",
  },
  // ── Post-creation contextual upsells (Sprint 8C) ──
  {
    id: "sms-after-event",
    trigger: "created_event",
    icon: Phone,
    title: "Text your guests the link?",
    description: "Glass can send SMS invites with the event link — guests RSVP right from their phone.",
    cta: "Set up SMS",
    route: "/settings",
    gradient: "from-primary/20 to-accent/10",
  },
  {
    id: "remind-after-event",
    trigger: "created_event",
    icon: Bell,
    title: "Auto-remind guests before the event",
    description: "Glass sends a friendly reminder 24 hours before — no nagging required.",
    cta: "Enable Reminders",
    route: "/settings",
    gradient: "from-accent/15 to-primary/10",
  },
  {
    id: "email-after-announcement",
    trigger: "created_announcement",
    icon: Mail,
    title: "Email this to everyone?",
    description: "One click sends a beautiful email version of your announcement to your contact list.",
    cta: "Set up Email",
    route: "/campaigns",
    gradient: "from-accent/20 to-primary/10",
  },
  {
    id: "calendar-after-event",
    trigger: "created_event",
    icon: CalendarDays,
    title: "Add 'Save the Date' to your page?",
    description: "Guests get a one-tap 'Add to Calendar' button — Google, Apple, Outlook.",
    cta: "Add Calendar",
    route: "/chat?create=page",
    gradient: "from-primary/15 to-muted/20",
  },
  {
    id: "track-rsvps",
    trigger: "created_event",
    icon: MessageCircle,
    title: "Track RSVPs and get updates?",
    description: "Glass can text you when guests RSVP and send you a daily headcount update.",
    cta: "Enable Tracking",
    route: "/settings",
    gradient: "from-accent/15 to-primary/15",
  },
  {
    id: "privacy-after-memory",
    trigger: "first_memory_view",
    icon: Shield,
    title: "You control your data",
    description: "Three privacy tiers, PII auto-redaction, configurable retention. Your behavioral memory is yours alone.",
    cta: "Privacy Settings",
    route: "/settings",
    gradient: "from-muted/20 to-primary/10",
  },
];

const STORAGE_KEY = "glass_cascade_seen";

function getSeenReveals(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch { return []; }
}

function markSeen(id: string) {
  const seen = getSeenReveals();
  if (!seen.includes(id)) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...seen, id]));
  }
}

export function useCapabilityCascade() {
  const [activeReveal, setActiveReveal] = useState<CascadeReveal | null>(null);

  const triggerCascade = useCallback((trigger: string) => {
    const seen = getSeenReveals();
    const reveal = REVEALS.find(r => r.trigger === trigger && !seen.includes(r.id));
    if (reveal) {
      // Delay slightly so the user sees their action complete first
      setTimeout(() => setActiveReveal(reveal), 1500);
    }
  }, []);

  const dismiss = useCallback(() => {
    if (activeReveal) {
      markSeen(activeReveal.id);
      setActiveReveal(null);
    }
  }, [activeReveal]);

  return { activeReveal, triggerCascade, dismiss };
}

interface CapabilityCascadeProps {
  reveal: CascadeReveal | null;
  onDismiss: () => void;
}

export default function CapabilityCascade({ reveal, onDismiss }: CapabilityCascadeProps) {
  const navigate = useNavigate();

  if (!reveal) return null;

  const Icon = reveal.icon;

  return (
    <AnimatePresence>
      <motion.div
        key={reveal.id}
        initial={{ opacity: 0, y: 60, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="fixed bottom-6 right-6 z-50 max-w-sm"
      >
        <div className={`relative rounded-2xl border border-border bg-gradient-to-br ${reveal.gradient} backdrop-blur-xl shadow-2xl overflow-hidden`}>
          {/* Shimmer accent */}
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
          
          <div className="p-5">
            <button
              onClick={onDismiss}
              className="absolute top-3 right-3 p-1 rounded-full hover:bg-muted/50 text-muted-foreground transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 shrink-0">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-1">
                  <Sparkles className="h-3 w-3 text-primary" />
                  <span className="text-[10px] font-medium text-primary uppercase tracking-wide">Did you know?</span>
                </div>
                <h4 className="text-sm font-semibold text-foreground mb-1 leading-tight">
                  {reveal.title}
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                  {reveal.description}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    className="h-8 text-xs px-4"
                    onClick={() => {
                      markSeen(reveal.id);
                      onDismiss();
                      navigate(reveal.route);
                    }}
                  >
                    {reveal.cta}
                    <ArrowRight className="h-3 w-3 ml-1" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-muted-foreground"
                    onClick={onDismiss}
                  >
                    Later
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
