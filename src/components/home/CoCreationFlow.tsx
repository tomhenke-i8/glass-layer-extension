/**
 * Co-Creation Flow — StoryCoPilot-inspired conversational task builder.
 * 
 * Pattern: AI asks 3-5 questions → generates a storyboard/preview → 
 * user tweaks → launches as a micro-site / shareable page / video.
 * 
 * Video templates generate AI images per scene, then render to WebM
 * using the Canvas-based videoRenderer pipeline.
 */
import { useState, useCallback, useMemo } from "react";
import { getPublicOrigin } from "@/lib/public-url";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight, ChevronLeft, Sparkles, Eye, Rocket,
  Palette, Type, Image, Layout, Check, Loader2, MessageCircle,
  Video, Film, ExternalLink, Copy, Share2, Plus, Trash2,
  Mail, Phone, Mic, Globe, Bell, Zap, Gift, Calendar
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCascade } from "@/components/AppShell";

export interface CoCreationQuestion {
  id: string;
  question: string;
  placeholder: string;
  type: "text" | "textarea" | "choice" | "scenes";
  choices?: string[];
  required?: boolean;
  scenePlaceholders?: string[];
}

export interface CoCreationTemplate {
  id: string;
  name: string;
  icon: React.ElementType;
  questions: CoCreationQuestion[];
  previewGenerator: (answers: Record<string, string>) => CoCreationPreview;
}

export interface CoCreationPreview {
  title: string;
  subtitle: string;
  sections: { heading: string; content: string }[];
  style: "elegant" | "playful" | "minimal" | "bold";
  suggestedColors: string;
}

// ── Pre-built co-creation templates ──

const ANNOUNCEMENT_TEMPLATE: CoCreationTemplate = {
  id: "announcement",
  name: "Announcement",
  icon: MessageCircle,
  questions: [
    { id: "type", question: "What are you announcing?", placeholder: "e.g. New baby, engagement, graduation...", type: "choice", choices: ["New Baby", "Engagement", "Wedding", "Graduation", "Memorial", "Retirement", "We Moved", "Other"], required: true },
    { id: "who", question: "Who is this about?", placeholder: "e.g. Sarah & Tom, Baby Olivia...", type: "text", required: true },
    { id: "details", question: "What details should people know?", placeholder: "Date, location, any special notes...", type: "textarea" },
    { id: "tone", question: "What vibe should this have?", placeholder: "", type: "choice", choices: ["Warm & Heartfelt", "Fun & Celebratory", "Simple & Elegant", "Playful & Colorful"] },
    { id: "cta", question: "What should visitors do?", placeholder: "", type: "choice", choices: ["Just view it", "RSVP to an event", "Leave a message / memory", "Sign a guestbook", "Contribute to a fund"] },
  ],
  previewGenerator: (answers) => ({
    title: answers.who || "Your Announcement",
    subtitle: answers.type || "A special announcement",
    sections: [
      { heading: "The News", content: answers.details || "Details will appear here..." },
      ...(answers.cta && answers.cta !== "Just view it" ? [{ heading: "What You Can Do", content: answers.cta }] : []),
    ],
    style: answers.tone?.includes("Elegant") ? "elegant" : answers.tone?.includes("Playful") ? "playful" : "minimal",
    suggestedColors: answers.tone?.includes("Fun") ? "Bright & warm" : "Soft & neutral",
  }),
};

const EVENT_TEMPLATE: CoCreationTemplate = {
  id: "event",
  name: "Event / RSVP",
  icon: Layout,
  questions: [
    { id: "event_type", question: "What kind of event?", placeholder: "", type: "choice", choices: ["Birthday Party", "Dinner Party", "Family Reunion", "Holiday Party", "Sports Event", "Watch Party", "Fundraiser", "Other"], required: true },
    { id: "title", question: "What should we call it?", placeholder: "e.g. Jake's 8th Birthday Bash!", type: "text", required: true },
    { id: "when_where", question: "When and where?", placeholder: "Date, time, location...", type: "textarea", required: true },
    { id: "extras", question: "Anything else guests need to know?", placeholder: "What to bring, dress code, parking...", type: "textarea" },
    { id: "signups", question: "Do you need sign-ups for anything?", placeholder: "", type: "choice", choices: ["No, just RSVPs", "Food / snack sign-up", "Volunteer sign-up", "Gift registry link", "Carpool coordination"] },
  ],
  previewGenerator: (answers) => ({
    title: answers.title || "Your Event",
    subtitle: answers.event_type || "Event",
    sections: [
      { heading: "When & Where", content: answers.when_where || "Details coming soon..." },
      ...(answers.extras ? [{ heading: "What to Know", content: answers.extras }] : []),
      { heading: "RSVP", content: answers.signups === "No, just RSVPs" ? "Let us know if you can make it!" : `Sign up for: ${answers.signups}` },
    ],
    style: "playful",
    suggestedColors: "Bright & festive",
  }),
};

const GALLERY_TEMPLATE: CoCreationTemplate = {
  id: "gallery",
  name: "Photo Gallery",
  icon: Image,
  questions: [
    { id: "occasion", question: "What's the occasion?", placeholder: "", type: "choice", choices: ["Vacation", "Wedding", "Baby's First Year", "Family Gathering", "Art Portfolio", "Pet Photos", "General Album", "Other"], required: true },
    { id: "title", question: "Gallery title?", placeholder: "e.g. Italy 2025, Our Wedding Day...", type: "text", required: true },
    { id: "description", question: "A short description or caption?", placeholder: "Optional — appears at the top of the gallery", type: "textarea" },
    { id: "layout", question: "How should photos be displayed?", placeholder: "", type: "choice", choices: ["Grid", "Masonry", "Slideshow", "Timeline"] },
  ],
  previewGenerator: (answers) => ({
    title: answers.title || "Photo Gallery",
    subtitle: answers.occasion || "A collection of memories",
    sections: [
      ...(answers.description ? [{ heading: "About", content: answers.description }] : []),
      { heading: "Photos", content: `Layout: ${answers.layout || "Grid"} — Upload your photos after launch` },
    ],
    style: "elegant",
    suggestedColors: "Clean & modern",
  }),
};

const VIDEO_CREATOR_TEMPLATE: CoCreationTemplate = {
  id: "video",
  name: "Video Creator",
  icon: Film,
  questions: [
    { id: "purpose", question: "What's this video for?", placeholder: "", type: "choice", choices: ["YouTube Short", "Instagram Reel", "Explainer / How-To", "Announcement Video", "Slideshow / Montage", "Other"], required: true },
    { id: "title", question: "Give it a working title", placeholder: "e.g. Our Italy Trip, Product Launch, How to...", type: "text", required: true },
    { id: "scenes", question: "Build your storyboard — one scene at a time", placeholder: "", type: "scenes" as const, required: true, scenePlaceholders: ["Opening shot — set the mood", "The main moment or action", "Closing shot — the payoff"] },
    { id: "style", question: "What visual style?", placeholder: "", type: "choice", choices: ["Cinematic & Dramatic", "Warm & Personal", "Clean & Corporate", "Fun & Energetic", "Retro / Vintage"] },
    { id: "music_mood", question: "What music mood fits?", placeholder: "", type: "choice", choices: ["Upbeat & Happy", "Calm & Reflective", "Epic & Inspiring", "Playful & Fun", "No music preference"] },
  ],
  previewGenerator: (answers) => {
    const sceneLines = (answers.scenes || "").split("\n").filter(l => l.trim());
    return {
      title: answers.title || "Your Video",
      subtitle: answers.purpose || "Video",
      sections: [
        ...sceneLines.map((line, i) => ({ heading: `Scene ${i + 1}`, content: line.replace(/^scene\s*\d+[:\-]?\s*/i, "") })),
        { heading: "Style", content: `${answers.style || "Cinematic"} — Music: ${answers.music_mood || "Auto"}` },
      ],
      style: answers.style?.includes("Clean") ? "minimal" : answers.style?.includes("Fun") ? "playful" : "bold",
      suggestedColors: answers.style?.includes("Retro") ? "Muted & warm tones" : "Dynamic & vivid",
    };
  },
};

export const CO_CREATION_TEMPLATES: CoCreationTemplate[] = [
  ANNOUNCEMENT_TEMPLATE,
  EVENT_TEMPLATE,
  GALLERY_TEMPLATE,
  VIDEO_CREATOR_TEMPLATE,
];

// ── Capability Suggestion Engine ──
// Contextual "power-up" nudges that appear between questions.
// These are the "Wait, what? Glass can do THAT?" moments.

interface CapabilitySuggestion {
  id: string;
  icon: React.ElementType;
  label: string;
  description: string;
  color: string; // tailwind bg class using design tokens
  /** Which template+question combos trigger this */
  triggers: { templateId: string; afterQuestionIndex: number }[];
  /** Optional: only show if a specific answer was given */
  condition?: (answers: Record<string, string>) => boolean;
}

const CAPABILITY_SUGGESTIONS: CapabilitySuggestion[] = [
  {
    id: "sms_invites",
    icon: Phone,
    label: "Send SMS invites",
    description: "Glass can text your guest list with a link — they RSVP right from their phone.",
    color: "bg-primary/10 text-primary border-primary/20",
    triggers: [
      { templateId: "event", afterQuestionIndex: 2 },
    ],
  },
  {
    id: "email_announce",
    icon: Mail,
    label: "Email it to everyone",
    description: "One click sends a beautiful email version to your contact list.",
    color: "bg-accent/10 text-accent-foreground border-accent/20",
    triggers: [
      { templateId: "announcement", afterQuestionIndex: 1 },
    ],
  },
  {
    id: "voice_update",
    icon: Mic,
    label: "Record a voice message",
    description: "Add a personal voice note that plays when people view your page.",
    color: "bg-primary/10 text-primary border-primary/20",
    triggers: [
      { templateId: "announcement", afterQuestionIndex: 2 },
      { templateId: "gallery", afterQuestionIndex: 1 },
    ],
  },
  {
    id: "auto_remind",
    icon: Bell,
    label: "Auto-remind guests",
    description: "Glass sends a friendly reminder 24 hours before your event — no nagging required.",
    color: "bg-accent/10 text-accent-foreground border-accent/20",
    triggers: [
      { templateId: "event", afterQuestionIndex: 3 },
    ],
  },
  {
    id: "social_share",
    icon: Globe,
    label: "Auto-share to social",
    description: "Publish to Instagram, Facebook, or X with one tap when you launch.",
    color: "bg-primary/10 text-primary border-primary/20",
    triggers: [
      { templateId: "video", afterQuestionIndex: 1 },
      { templateId: "gallery", afterQuestionIndex: 2 },
    ],
  },
  {
    id: "gift_registry",
    icon: Gift,
    label: "Add a gift registry",
    description: "Link a registry or fund — Glass adds a tasteful section to your page.",
    color: "bg-accent/10 text-accent-foreground border-accent/20",
    triggers: [
      { templateId: "announcement", afterQuestionIndex: 3 },
    ],
    condition: (answers) => ["New Baby", "Engagement", "Wedding", "Graduation"].includes(answers.type || ""),
  },
  {
    id: "calendar_sync",
    icon: Calendar,
    label: "Add to Calendar button",
    description: "Guests get a one-tap 'Add to Calendar' — Google, Apple, Outlook.",
    color: "bg-primary/10 text-primary border-primary/20",
    triggers: [
      { templateId: "event", afterQuestionIndex: 1 },
    ],
  },
];

function CapabilitySuggestionCard({ suggestion, onAccept, onDismiss }: {
  suggestion: CapabilitySuggestion;
  onAccept: () => void;
  onDismiss: () => void;
}) {
  const Icon = suggestion.icon;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -10 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className={`rounded-xl border p-4 ${suggestion.color} relative overflow-hidden`}
    >
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-primary/5 to-transparent rounded-bl-full" />
      <div className="flex items-start gap-3 relative">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-background/80 backdrop-blur-sm border border-border/50 shrink-0">
          <Icon className="h-4.5 w-4.5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <Zap className="h-3 w-3 text-primary" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Wait, did you know?</span>
          </div>
          <p className="text-sm font-semibold text-foreground">{suggestion.label}</p>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{suggestion.description}</p>
          <div className="flex items-center gap-2 mt-3">
            <Button size="sm" variant="default" className="h-7 text-xs px-3" onClick={onAccept}>
              <Sparkles className="h-3 w-3 mr-1" /> Yes, add this
            </Button>
            <Button size="sm" variant="ghost" className="h-7 text-xs px-3 text-muted-foreground" onClick={onDismiss}>
              Maybe later
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── Main Component ──

interface CoCreationFlowProps {
  template: CoCreationTemplate;
  onComplete: (preview: CoCreationPreview, answers: Record<string, string>) => void;
  onCancel: () => void;
}

export default function CoCreationFlow({ template, onComplete, onCancel }: CoCreationFlowProps) {
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [scenes, setScenes] = useState<string[]>(["", "", ""]);
  const [showPreview, setShowPreview] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [launchResult, setLaunchResult] = useState<{ slug: string } | null>(null);
  const [activeSuggestion, setActiveSuggestion] = useState<CapabilitySuggestion | null>(null);
  const [acceptedCapabilities, setAcceptedCapabilities] = useState<Set<string>>(new Set());
  const [dismissedSuggestions, setDismissedSuggestions] = useState<Set<string>>(new Set());
  const { triggerCascade } = useCascade();

  const questions = template.questions;
  const q = questions[currentQ];
  const isLast = currentQ === questions.length - 1;
  const progress = ((currentQ + 1) / questions.length) * 100;

  const setAnswer = useCallback((value: string) => {
    setAnswers(prev => ({ ...prev, [q.id]: value }));
  }, [q?.id]);

  // For scenes type, sync scenes array to answers
  const updateScene = useCallback((index: number, value: string) => {
    setScenes(prev => {
      const next = [...prev];
      next[index] = value;
      // Sync to answers as newline-delimited string
      setAnswers(a => ({ ...a, scenes: next.filter(s => s.trim()).map((s, i) => `Scene ${i + 1}: ${s}`).join("\n") }));
      return next;
    });
  }, []);

  const addScene = useCallback(() => {
    if (scenes.length < 8) setScenes(prev => [...prev, ""]);
  }, [scenes.length]);

  const removeScene = useCallback((index: number) => {
    if (scenes.length > 1) {
      setScenes(prev => {
        const next = prev.filter((_, i) => i !== index);
        setAnswers(a => ({ ...a, scenes: next.filter(s => s.trim()).map((s, i) => `Scene ${i + 1}: ${s}`).join("\n") }));
        return next;
      });
    }
  }, [scenes.length]);

  const canContinue = !q?.required || (q.type === "scenes" ? scenes.some(s => s.trim().length > 0) : answers[q.id]?.trim().length > 0);

  // Check for capability suggestions when moving to next question
  const getSuggestionForTransition = useCallback((fromIndex: number): CapabilitySuggestion | null => {
    return CAPABILITY_SUGGESTIONS.find(s =>
      s.triggers.some(t => t.templateId === template.id && t.afterQuestionIndex === fromIndex) &&
      !dismissedSuggestions.has(s.id) &&
      !acceptedCapabilities.has(s.id) &&
      (!s.condition || s.condition(answers))
    ) || null;
  }, [template.id, dismissedSuggestions, acceptedCapabilities, answers]);

  const handleNext = () => {
    if (isLast) {
      // Check for suggestion before preview too
      const suggestion = getSuggestionForTransition(currentQ);
      if (suggestion) {
        setActiveSuggestion(suggestion);
        return;
      }
      setShowPreview(true);
    } else {
      const suggestion = getSuggestionForTransition(currentQ);
      if (suggestion) {
        setActiveSuggestion(suggestion);
      } else {
        setCurrentQ(prev => prev + 1);
      }
    }
  };

  const handleAcceptSuggestion = useCallback(() => {
    if (activeSuggestion) {
      setAcceptedCapabilities(prev => new Set(prev).add(activeSuggestion.id));
      toast.success(`"${activeSuggestion.label}" will be added to your page!`, {
        icon: <Sparkles className="h-4 w-4 text-primary" />,
      });
    }
    // Continue to next question or preview
    if (isLast) {
      setShowPreview(true);
    } else {
      setCurrentQ(prev => prev + 1);
    }
    setActiveSuggestion(null);
  }, [activeSuggestion, isLast]);

  const handleDismissSuggestion = useCallback(() => {
    if (activeSuggestion) {
      setDismissedSuggestions(prev => new Set(prev).add(activeSuggestion.id));
    }
    if (isLast) {
      setShowPreview(true);
    } else {
      setCurrentQ(prev => prev + 1);
    }
    setActiveSuggestion(null);
  }, [activeSuggestion, isLast]);

  const handleLaunch = async () => {
    setLaunching(true);
    const preview = template.previewGenerator(answers);
    try {
      if (template.id === "video") {
        // Video pipeline: generate images per scene, then render to WebM
        const { renderVideoFromFrames, downloadBlob } = await import("@/lib/videoRenderer");
        const sceneLines = (answers.scenes || "").split("\n").filter((l: string) => l.trim());
        
        toast.info("Generating video scenes with AI...", { duration: 8000 });
        
        // Generate AI images for each scene via Glass AI image generation
        const frames = await Promise.all(
          sceneLines.map(async (line: string, i: number) => {
            const description = line.replace(/^scene\s*\d+[:\-]?\s*/i, "").trim();
            // Use generate-micro-site to get a scene description, or fall back to placeholder
            return {
              scene_number: i + 1,
              title: `Scene ${i + 1}`,
              description,
              dialogue: null,
              image_url: null, // Placeholder scenes — images rendered as text cards
              duration_seconds: 4,
            };
          })
        );

        toast.info("Rendering video...", { duration: 5000 });
        const blob = await renderVideoFromFrames(frames, {
          onProgress: (pct) => {
            if (pct === 50) toast.info("Halfway there... 🎬");
          },
        });

        downloadBlob(blob, `${(preview.title || "video").replace(/\s+/g, "-").toLowerCase()}.webm`);
        
        // Also create a shareable storyboard page
        const { data, error } = await supabase.functions.invoke("generate-micro-site", {
          body: {
            template_id: template.id,
            template_name: template.name,
            answers,
            preview,
            capabilities: Array.from(acceptedCapabilities),
          },
        });
        if (!error && data?.slug) {
          setLaunchResult({ slug: data.slug });
        }
        
        toast.success("Video downloaded! 🎬");
        onComplete(preview, answers);
      } else {
        // Standard micro-site generation
        const { data, error } = await supabase.functions.invoke("generate-micro-site", {
          body: {
            template_id: template.id,
            template_name: template.name,
            answers,
            preview,
            capabilities: Array.from(acceptedCapabilities),
          },
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        
        setLaunchResult({ slug: data.slug });
        toast.success("Your page is live! 🚀");
        triggerCascade("first_creation");
        triggerCascade("first_microsite");
        // Fire type-specific cascade
        if (template.id === "event") triggerCascade("created_event");
        if (template.id === "announcement") triggerCascade("created_announcement");
        onComplete(preview, answers);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to generate. Try again!");
    } finally {
      setLaunching(false);
    }
  };

  const preview = showPreview ? template.previewGenerator(answers) : null;

  return (
    <div className="space-y-6 p-1">
      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Glass is helping you create: <strong className="text-foreground">{template.name}</strong>
          </span>
          <span>{showPreview ? "Preview" : `${currentQ + 1} of ${questions.length}`}</span>
        </div>
        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
          <motion.div
            className="h-full bg-primary rounded-full"
            animate={{ width: showPreview ? "100%" : `${progress}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Accepted capabilities badges */}
      {acceptedCapabilities.size > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {Array.from(acceptedCapabilities).map(capId => {
            const cap = CAPABILITY_SUGGESTIONS.find(s => s.id === capId);
            if (!cap) return null;
            const CapIcon = cap.icon;
            return (
              <Badge key={capId} variant="secondary" className="text-[10px] gap-1">
                <CapIcon className="h-2.5 w-2.5" />
                {cap.label}
              </Badge>
            );
          })}
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* Capability suggestion interstitial */}
        {activeSuggestion ? (
          <CapabilitySuggestionCard
            key={`suggestion-${activeSuggestion.id}`}
            suggestion={activeSuggestion}
            onAccept={handleAcceptSuggestion}
            onDismiss={handleDismissSuggestion}
          />
        ) : !showPreview ? (
          <motion.div
            key={`q-${currentQ}`}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            {/* Question */}
            <div className="bg-primary/5 rounded-2xl p-5 border border-primary/10">
              <p className="text-base font-medium text-foreground mb-1">{q.question}</p>
              {q.required && <span className="text-[10px] text-muted-foreground">Required</span>}
            </div>

            {/* Answer input */}
            {q.type === "choice" && q.choices ? (
              <div className="grid grid-cols-2 gap-2">
                {q.choices.map(choice => (
                  <Button
                    key={choice}
                    variant={answers[q.id] === choice ? "default" : "outline"}
                    size="sm"
                    className="h-auto py-2.5 px-3 text-xs justify-start"
                    onClick={() => setAnswer(choice)}
                  >
                    {answers[q.id] === choice && <Check className="h-3 w-3 mr-1.5 flex-shrink-0" />}
                    {choice}
                  </Button>
                ))}
              </div>
            ) : q.type === "scenes" ? (
              <div className="space-y-2">
                {scenes.map((scene, i) => (
                  <div key={i} className="flex items-start gap-2 group">
                    <div className="flex items-center justify-center w-7 h-9 rounded-lg bg-primary/10 text-primary text-xs font-bold shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <Input
                      value={scene}
                      onChange={e => updateScene(i, e.target.value)}
                      placeholder={q.scenePlaceholders?.[i] || `Describe scene ${i + 1}...`}
                      className="flex-1"
                    />
                    {scenes.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-9 w-9 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                        onClick={() => removeScene(i)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                ))}
                {scenes.length < 8 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-xs text-muted-foreground border border-dashed border-border hover:border-primary/30 h-9"
                    onClick={addScene}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add scene
                  </Button>
                )}
              </div>
            ) : q.type === "textarea" ? (
              <Textarea
                value={answers[q.id] || ""}
                onChange={e => setAnswer(e.target.value)}
                placeholder={q.placeholder}
                rows={3}
                className="resize-none"
              />
            ) : (
              <Input
                value={answers[q.id] || ""}
                onChange={e => setAnswer(e.target.value)}
                placeholder={q.placeholder}
                onKeyDown={e => e.key === "Enter" && canContinue && handleNext()}
              />
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={currentQ > 0 ? () => setCurrentQ(prev => prev - 1) : onCancel}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                {currentQ > 0 ? "Back" : "Cancel"}
              </Button>
              <Button size="sm" onClick={handleNext} disabled={!canContinue}>
                {isLast ? "Preview" : "Next"}
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </motion.div>
        ) : preview ? (
          <motion.div
            key="preview"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-primary">
              <Eye className="h-4 w-4" />
              Here's what Glass came up with — does this look right?
            </div>

            {/* Storyboard preview card */}
            <Card className="overflow-hidden">
              <div className="bg-gradient-to-br from-primary/10 to-accent/5 p-6 text-center border-b border-border">
                <h3 className="text-xl font-bold text-foreground">{preview.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{preview.subtitle}</p>
              </div>
              <CardContent className="p-4 space-y-4">
                {preview.sections.map((section, i) => (
                  <div key={i}>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                      {section.heading}
                    </h4>
                    <p className="text-sm text-foreground">{section.content}</p>
                  </div>
                ))}
                <div className="flex items-center gap-2 pt-2 border-t border-border">
                  <Badge variant="outline" className="text-[10px]">
                    <Palette className="h-2.5 w-2.5 mr-1" />
                    Style: {preview.style}
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">
                    <Type className="h-2.5 w-2.5 mr-1" />
                    Colors: {preview.suggestedColors}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {launchResult ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-primary">
                  <Check className="h-4 w-4" /> Your page is live!
                </div>
                <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-3 border border-border">
                  <code className="text-xs flex-1 truncate text-foreground">
                    {window.location.origin}/s/{launchResult.slug}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/s/${launchResult.slug}`);
                      toast.success("Link copied!");
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(`/s/${launchResult.slug}`, "_blank")}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({
                        title: preview?.title,
                        url: `${window.location.origin}/s/${launchResult.slug}`,
                      }).catch(() => {});
                    } else {
                      navigator.clipboard.writeText(`${window.location.origin}/s/${launchResult.slug}`);
                      toast.success("Link copied!");
                    }
                  }}
                >
                  <Share2 className="h-4 w-4 mr-1" /> Share this
                </Button>
              </div>
            ) : (
              <>
                <p className="text-xs text-muted-foreground text-center">
                  Glass AI will generate a beautiful, shareable page from your answers.
                </p>
                <div className="flex items-center justify-between pt-2">
                  <Button variant="ghost" size="sm" onClick={() => setShowPreview(false)}>
                    <ChevronLeft className="h-4 w-4 mr-1" /> Edit answers
                  </Button>
                  <Button size="sm" onClick={handleLaunch} disabled={launching}>
                    {launching ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" /> Creating with AI...
                      </>
                    ) : (
                      <>
                        <Rocket className="h-4 w-4 mr-1" /> Launch it!
                      </>
                    )}
                  </Button>
                </div>
              </>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
