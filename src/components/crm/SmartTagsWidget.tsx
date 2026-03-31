import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tag, Loader2, Plus } from "lucide-react";

interface Props {
  contactId: string;
  contact: {
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    title: string | null;
    tags: string[] | null;
    notes: string | null;
    source: string | null;
  };
  companyName?: string;
  recentActivities: { title: string; activity_type: string }[];
}

export default function SmartTagsWidget({ contactId, contact, companyName, recentActivities }: Props) {
  const queryClient = useQueryClient();
  const [suggestedTags, setSuggestedTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const addTag = useMutation({
    mutationFn: async (tag: string) => {
      const existing = contact.tags || [];
      if (existing.includes(tag)) return;
      const { error } = await supabase
        .from("contacts")
        .update({ tags: [...existing, tag] })
        .eq("id", contactId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["contacts"] }),
  });

  const generate = async () => {
    setLoading(true);
    try {
      const context = `
Contact: ${contact.first_name} ${contact.last_name}, ${contact.title || "no title"} at ${companyName || "unknown company"}
Source: ${contact.source}, Email: ${contact.email}
Notes: ${contact.notes || "none"}
Activities: ${recentActivities.slice(0, 5).map(a => a.title).join("; ") || "none"}
Existing tags: ${contact.tags?.join(", ") || "none"}
      `.trim();

      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: [
            {
              role: "system",
              content: "Generate 4-6 smart CRM tags for this contact. Tags should classify relationship type (Decision Maker, Gatekeeper, Champion, End User), engagement level (Hot Lead, Warm, Cold, At Risk, Nurturing), or intent (Ready to Buy, Evaluating, Information Gathering). Return only a JSON array of short tag strings. Do NOT repeat existing tags.",
            },
            { role: "user", content: context },
          ],
        },
      });

      if (error) throw error;
      const text = data?.choices?.[0]?.message?.content || data?.reply || "";
      try {
        const parsed = JSON.parse(text);
        setSuggestedTags(Array.isArray(parsed) ? parsed : []);
      } catch {
        setSuggestedTags(text.split(",").map((t: string) => t.trim()).filter(Boolean));
      }
    } catch {
      setSuggestedTags(["Error generating tags"]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      {suggestedTags.length === 0 ? (
        <Button size="sm" variant="outline" className="w-full gap-2" onClick={generate} disabled={loading}>
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Tag className="h-3.5 w-3.5" />}
          {loading ? "Analyzing..." : "AI Smart Tags"}
        </Button>
      ) : (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
            <Tag className="h-3 w-3" /> Suggested Tags
          </p>
          <div className="flex flex-wrap gap-1.5">
            {suggestedTags.map((tag) => {
              const alreadyAdded = contact.tags?.includes(tag);
              return (
                <Badge
                  key={tag}
                  variant={alreadyAdded ? "secondary" : "outline"}
                  className={`text-xs cursor-pointer transition-all ${
                    alreadyAdded ? "opacity-50" : "hover:bg-primary/10 hover:border-primary/30"
                  }`}
                  onClick={() => !alreadyAdded && addTag.mutate(tag)}
                >
                  {!alreadyAdded && <Plus className="h-2.5 w-2.5 mr-0.5" />}
                  {tag}
                </Badge>
              );
            })}
          </div>
          <Button size="sm" variant="ghost" className="text-xs h-6 px-2" onClick={generate}>Regenerate</Button>
        </div>
      )}
    </div>
  );
}
