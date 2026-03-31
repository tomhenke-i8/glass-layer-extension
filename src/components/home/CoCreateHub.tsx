/**
 * CoCreate Hub — "Create Together" section for Personal mode.
 * 
 * Surfaces creative co-creation tools using a unified conversational flow.
 * When a user picks a creation type, they enter a chat-based co-creation
 * experience where Glass AI adapts to their vision.
 */
import { useState } from "react";
import { motion } from "framer-motion";
import {
  Music, Film, Image, FileText, Sparkles, ArrowRight,
  Palette, BookOpen, Wand2, Megaphone, Presentation
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import CreationStudioOverlay, { type StoryboardSection } from "@/components/creation/CreationStudioOverlay";
import { useCascade } from "@/components/AppShell";

// Display cards for the hub
const CREATE_CARDS = [
  { id: "video", icon: Film, title: "Create a Video", desc: "Describe your vision — Glass builds the storyboard with you", tag: "AI Video" },
  { id: "music", icon: Music, title: "Create Music", desc: "Tell Glass the mood and purpose — get an original track", tag: "AI Music" },
  { id: "image", icon: Image, title: "Create an Image", desc: "Describe it, iterate together, download or share", tag: "AI Image" },
  { id: "story", icon: BookOpen, title: "Write Together", desc: "Stories, blog posts, scripts — co-write with AI", tag: "AI Writing" },
  { id: "page", icon: Palette, title: "Build a Page", desc: "Announcements, galleries, events — shareable pages", tag: "AI Page" },
  { id: "campaign", icon: Megaphone, title: "Plan a Campaign", desc: "Outreach, ads, launches — structured and ready to run", tag: "AI Campaign" },
];

interface CoCreateHubProps {
  onLaunch: (prompt: string) => void;
}

export default function CoCreateHub({ onLaunch }: CoCreateHubProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeCreation, setActiveCreation] = useState<{ id: string; label: string } | null>(null);
  const { triggerCascade } = useCascade();

  const [publishing, setPublishing] = useState(false);

  const handlePublish = async (sections: StoryboardSection[]) => {
    if (!user || publishing) return;
    setPublishing(true);
    try {
      const title = activeCreation?.label || "Untitled Creation";
      const templateId = activeCreation?.id || "general";

      toast.info("Generating your page with AI — this takes ~15 seconds…");

      const { data, error } = await supabase.functions.invoke("generate-micro-site", {
        body: {
          template_id: templateId,
          template_name: title,
          answers: {},
          preview: {
            title,
            subtitle: `${title} — created with Glass AI`,
            style: "elegant",
            suggestedColors: "modern gradient",
            sections: sections.map(s => ({ heading: s.heading, content: s.content })),
          },
          capabilities: [],
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const slug = data?.slug;
      toast.success("Published! Your live page is ready.", {
        action: slug ? { label: "Open", onClick: () => window.open(`/s/${slug}`, "_blank") } : undefined,
      });
      triggerCascade("first_creation");
      triggerCascade("first_microsite");
      setActiveCreation(null);
      navigate("/creations");
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate page");
    } finally {
      setPublishing(false);
    }
  };

  if (activeCreation) {
    return (
      <div className="max-w-6xl mx-auto">
        <CreationStudioOverlay
          title={activeCreation.label}
          artifactType={activeCreation.id}
          onClose={() => setActiveCreation(null)}
          onPublish={handlePublish}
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
            onClick={() => setActiveCreation({ id: card.id, label: card.title })}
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
