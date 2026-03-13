/**
 * CoCreate Hub — "Create Together" section for Personal mode.
 * 
 * Surfaces creative co-creation tools (music, video, images, pages)
 * using AI-led back-and-forth flows. Branded as Glass AI capabilities,
 * not StoryCoPilot.
 */
import { useState } from "react";
import { motion } from "framer-motion";
import {
  Music, Film, Image, FileText, Sparkles, ArrowRight,
  Palette, Mic, BookOpen, Video, Wand2
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import CoCreationFlow, { 
  CO_CREATION_TEMPLATES, 
  type CoCreationTemplate, 
  type CoCreationPreview,
  type CoCreationQuestion 
} from "@/components/home/CoCreationFlow";

// ── Music Co-Creation Template ──

const MUSIC_TEMPLATE: CoCreationTemplate = {
  id: "music",
  name: "Music Creator",
  icon: Music,
  questions: [
    { id: "genre", question: "What genre or style?", placeholder: "", type: "choice", 
      choices: ["Pop / Indie", "Lo-Fi / Chill", "Hip-Hop / R&B", "Rock / Alt", "Classical / Cinematic", "Electronic / EDM", "Country / Folk", "Other"], required: true },
    { id: "mood", question: "What mood should it capture?", placeholder: "", type: "choice",
      choices: ["Happy & Upbeat", "Calm & Reflective", "Energetic & Powerful", "Melancholy & Beautiful", "Playful & Fun", "Dark & Intense"] },
    { id: "purpose", question: "What's this music for?", placeholder: "e.g. YouTube video background, personal song, workout playlist, gift for someone...", type: "text" },
    { id: "lyrics_idea", question: "Any lyrics or theme ideas? (optional)", placeholder: "A song about summer road trips, or just the feeling of it...", type: "textarea" },
    { id: "duration", question: "How long should it be?", placeholder: "", type: "choice",
      choices: ["30 seconds (clip)", "1-2 minutes (short)", "3-4 minutes (full song)", "5+ minutes (extended)"] },
  ],
  previewGenerator: (answers) => ({
    title: answers.purpose || "Your Music Track",
    subtitle: `${answers.genre || "Original"} · ${answers.mood || "Custom mood"}`,
    sections: [
      { heading: "Genre & Mood", content: `${answers.genre || "Custom"} — ${answers.mood || "You decide"}` },
      ...(answers.lyrics_idea ? [{ heading: "Theme / Lyrics", content: answers.lyrics_idea }] : []),
      { heading: "Duration", content: answers.duration || "Auto" },
    ],
    style: answers.mood?.includes("Calm") ? "elegant" : answers.mood?.includes("Playful") ? "playful" : "bold",
    suggestedColors: "Dynamic audio visualization",
  }),
};

// ── Image Co-Creation Template ──

const IMAGE_TEMPLATE: CoCreationTemplate = {
  id: "image",
  name: "Image Creator",
  icon: Image,
  questions: [
    { id: "type", question: "What kind of image?", placeholder: "", type: "choice",
      choices: ["Photo-realistic", "Digital Art / Illustration", "Logo / Icon", "Social Media Post", "Poster / Flyer", "Abstract / Artistic"], required: true },
    { id: "subject", question: "Describe what you want to see", placeholder: "e.g. A golden retriever sitting in a field of wildflowers at sunset...", type: "textarea", required: true },
    { id: "style", question: "Any style preference?", placeholder: "", type: "choice",
      choices: ["Vibrant & Colorful", "Minimalist & Clean", "Vintage / Retro", "Watercolor", "Comic / Cartoon", "Cinematic"] },
    { id: "use_case", question: "Where will you use this?", placeholder: "Social media, gift, print, website...", type: "text" },
  ],
  previewGenerator: (answers) => ({
    title: "Your Custom Image",
    subtitle: `${answers.type || "Image"} · ${answers.style || "Custom style"}`,
    sections: [
      { heading: "Description", content: answers.subject || "Your vision..." },
      { heading: "Style", content: `${answers.style || "Auto"} — ${answers.type || "Image"}` },
      ...(answers.use_case ? [{ heading: "Usage", content: answers.use_case }] : []),
    ],
    style: "bold",
    suggestedColors: answers.style?.includes("Vibrant") ? "Rich & vivid" : "Balanced & refined",
  }),
};

// ── Story / Book Template ──

const STORY_TEMPLATE: CoCreationTemplate = {
  id: "story",
  name: "Write Together",
  icon: BookOpen,
  questions: [
    { id: "format", question: "What are we writing?", placeholder: "", type: "choice",
      choices: ["Short Story", "Children's Book", "Blog Post", "Personal Essay", "Poetry", "Song Lyrics"], required: true },
    { id: "about", question: "What's it about?", placeholder: "e.g. A kid who discovers their dog can talk, but only during thunderstorms...", type: "textarea", required: true },
    { id: "tone", question: "What tone?", placeholder: "", type: "choice",
      choices: ["Funny & Light", "Heartfelt & Warm", "Mysterious & Dark", "Inspiring & Uplifting", "Educational & Clear"] },
    { id: "length", question: "How long?", placeholder: "", type: "choice",
      choices: ["Quick (1-2 pages)", "Medium (5-10 pages)", "Long (20+ pages)"] },
  ],
  previewGenerator: (answers) => ({
    title: answers.about?.slice(0, 40) || "Your Story",
    subtitle: answers.format || "Written creation",
    sections: [
      { heading: "Premise", content: answers.about || "Your idea..." },
      { heading: "Tone & Length", content: `${answers.tone || "Auto"} · ${answers.length || "Auto"}` },
    ],
    style: answers.tone?.includes("Mysterious") ? "bold" : "elegant",
    suggestedColors: "Typography-focused",
  }),
};

// All creative templates (including existing ones from CoCreationFlow)
const ALL_CREATE_TEMPLATES = [
  ...CO_CREATION_TEMPLATES,  // announcement, event, gallery, video
  MUSIC_TEMPLATE,
  IMAGE_TEMPLATE,
  STORY_TEMPLATE,
];

// Display cards for the hub
const CREATE_CARDS = [
  { id: "video", icon: Film, title: "Create a Video", desc: "Storyboard scenes, pick a style, Glass renders it", tag: "AI Video" },
  { id: "music", icon: Music, title: "Create Music", desc: "Pick a genre and mood — get an original track", tag: "AI Music" },
  { id: "image", icon: Image, title: "Create an Image", desc: "Describe it, pick a style, download or share", tag: "AI Image" },
  { id: "story", icon: BookOpen, title: "Write Together", desc: "Stories, poems, blog posts — co-write with AI", tag: "AI Writing" },
  { id: "announcement", icon: Sparkles, title: "Share Something", desc: "Announcements, invitations, memorial pages", tag: "Micro-Site" },
  { id: "gallery", icon: Palette, title: "Photo Gallery", desc: "Upload, arrange, share a beautiful gallery", tag: "Gallery" },
];

interface CoCreateHubProps {
  onLaunch: (prompt: string) => void;
}

export default function CoCreateHub({ onLaunch }: CoCreateHubProps) {
  const { user } = useAuth();
  const [activeTemplate, setActiveTemplate] = useState<CoCreationTemplate | null>(null);

  const handleCardClick = (id: string) => {
    const template = ALL_CREATE_TEMPLATES.find(t => t.id === id);
    if (template) {
      setActiveTemplate(template);
    }
  };

  const handleComplete = async (preview: CoCreationPreview, answers: Record<string, string>) => {
    // Persist creation to database
    if (user) {
      const { error } = await supabase.from("user_creations").insert({
        user_id: user.id,
        title: preview.title,
        creation_type: activeTemplate?.id || "custom",
        content: { answers, preview: { subtitle: preview.subtitle, sections: preview.sections, style: preview.style, suggestedColors: preview.suggestedColors } },
        metadata: { template_name: activeTemplate?.name },
        status: "draft",
      });
      if (error) {
        console.error("Failed to save creation:", error);
        toast.error("Failed to save your creation");
      } else {
        toast.success("Creation saved! Opening AI assistant...");
      }
    }

    const prompt = `I used the co-creation flow for "${activeTemplate?.name}". Title: "${preview.title}". Details: ${JSON.stringify(answers)}. Style: ${preview.style}. Please create this for me.`;
    setActiveTemplate(null);
    onLaunch(prompt);
  };

  if (activeTemplate) {
    return (
      <div className="max-w-xl mx-auto">
        <CoCreationFlow
          template={activeTemplate}
          onComplete={handleComplete}
          onCancel={() => setActiveTemplate(null)}
        />
      </div>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center gap-2 mb-4">
        <Wand2 className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">Create Together</h2>
        <Badge variant="secondary" className="text-[10px]">AI-Powered</Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CREATE_CARDS.map((card, i) => (
          <motion.button
            key={card.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            onClick={() => handleCardClick(card.id)}
            className="text-left p-4 rounded-2xl border border-border bg-card hover:border-primary/30 transition-all group"
          >
            <div className="flex items-start justify-between mb-2">
              <card.icon className="w-7 h-7 text-primary" />
              <Badge variant="outline" className="text-[9px] px-1.5">
                {card.tag}
              </Badge>
            </div>
            <h3 className="font-semibold text-foreground text-sm mb-1">{card.title}</h3>
            <p className="text-xs text-muted-foreground mb-2">{card.desc}</p>
            <span className="text-xs text-primary flex items-center gap-1 group-hover:gap-2 transition-all">
              Start creating <ArrowRight className="w-3 h-3" />
            </span>
          </motion.button>
        ))}
      </div>
    </motion.section>
  );
}
