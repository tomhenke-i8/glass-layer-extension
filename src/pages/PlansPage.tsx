import { useState, useCallback } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, CheckCircle2, Circle, Trash2, Sparkles, Loader2, Calendar, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import VoiceInputButton from "@/components/VoiceInputButton";

interface PlanItem {
  id: string;
  text: string;
  done: boolean;
  category?: string;
}

interface Plan {
  id: string;
  title: string;
  description: string;
  items: PlanItem[];
  created_at: string;
  status: "active" | "completed" | "archived";
}

export default function PlansPage() {
  usePageTitle("Plans");
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  // Load plans from user_creations with creation_type = 'plan'
  const { data: plans = [], isLoading } = useQuery({
    queryKey: ["plans", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from("user_creations")
        .select("*")
        .eq("user_id", user.id)
        .eq("creation_type", "plan")
        .order("created_at", { ascending: false });
      return (data || []).map((d): Plan => ({
        id: d.id,
        title: d.title,
        description: (d.content as any)?.description || "",
        items: ((d.content as any)?.items || []) as PlanItem[],
        created_at: d.created_at,
        status: d.status as Plan["status"],
      }));
    },
    enabled: !!user,
  });

  const savePlan = useMutation({
    mutationFn: async (plan: { title: string; description: string; items: PlanItem[] }) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("user_creations").insert({
        user_id: user.id,
        creation_type: "plan",
        title: plan.title,
        status: "active",
        content: JSON.parse(JSON.stringify({ description: plan.description, items: plan.items })),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["plans"] });
      toast.success("Plan created!");
    },
  });

  const updatePlanItems = useCallback(async (planId: string, items: PlanItem[]) => {
    const allDone = items.length > 0 && items.every(i => i.done);
    await supabase.from("user_creations").update({
      content: JSON.parse(JSON.stringify({ items })),
      status: allDone ? "completed" : "active",
    }).eq("id", planId);
    queryClient.invalidateQueries({ queryKey: ["plans"] });
  }, [queryClient]);

  const deletePlan = useCallback(async (planId: string) => {
    await supabase.from("user_creations").delete().eq("id", planId);
    queryClient.invalidateQueries({ queryKey: ["plans"] });
    toast.success("Plan removed");
  }, [queryClient]);

  const toggleItem = useCallback((plan: Plan, itemId: string) => {
    const updated = plan.items.map(i => i.id === itemId ? { ...i, done: !i.done } : i);
    updatePlanItems(plan.id, updated);
  }, [updatePlanItems]);

  // AI-generate a plan from natural language
  const generatePlan = useCallback(async (text: string) => {
    if (!text.trim()) return;
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("plan-steps", {
        body: { mode: "coach", goal: text },
      });
      if (error) throw error;

      const rawSteps = data?.steps || data?.plan?.steps || [];
      const items: PlanItem[] = rawSteps.map((s: any, i: number) => ({
        id: crypto.randomUUID(),
        text: s.instruction || s.description || `Step ${i + 1}`,
        done: false,
        category: s.skill || "general",
      }));

      if (items.length === 0) {
        items.push({ id: crypto.randomUUID(), text: text, done: false });
      }

      const title = text.length > 60 ? text.slice(0, 57) + "…" : text;
      await savePlan.mutateAsync({ title, description: text, items });
      setInput("");
    } catch (err) {
      console.error(err);
      toast.error("Could not generate plan — try again");
    } finally {
      setIsGenerating(false);
    }
  }, [savePlan]);

  const activePlans = plans.filter(p => p.status === "active");
  const completedPlans = plans.filter(p => p.status === "completed");

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Plans</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Describe what you want to accomplish and Glass AI will create a self-managing plan.
        </p>
      </div>

      {/* Plan creation input */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && input.trim()) generatePlan(input); }}
            placeholder="e.g. &quot;Plan my product launch this week&quot; or &quot;Organize today's priorities&quot;"
            className="flex-1 px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            disabled={isGenerating}
          />
          <VoiceInputButton
            onTranscript={(text) => { setInput(text); generatePlan(text); }}
            disabled={isGenerating}
          />
          <Button
            onClick={() => generatePlan(input)}
            disabled={isGenerating || !input.trim()}
            size="sm"
          >
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span className="ml-1.5">Create Plan</span>
          </Button>
        </div>
      </div>

      {/* Active Plans */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : activePlans.length === 0 && completedPlans.length === 0 ? (
        <div className="text-center py-16 space-y-3">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <Calendar className="w-7 h-7 text-primary" />
          </div>
          <p className="text-muted-foreground text-sm">No plans yet. Describe what you want to do above.</p>
        </div>
      ) : (
        <>
          {activePlans.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Active</h2>
              {activePlans.map(plan => (
                <PlanCard key={plan.id} plan={plan} onToggle={toggleItem} onDelete={deletePlan} />
              ))}
            </div>
          )}

          {completedPlans.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Completed</h2>
              {completedPlans.map(plan => (
                <PlanCard key={plan.id} plan={plan} onToggle={toggleItem} onDelete={deletePlan} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function PlanCard({ plan, onToggle, onDelete }: { plan: Plan; onToggle: (plan: Plan, itemId: string) => void; onDelete: (id: string) => void }) {
  const doneCount = plan.items.filter(i => i.done).length;
  const progress = plan.items.length > 0 ? (doneCount / plan.items.length) * 100 : 0;

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground truncate">{plan.title}</h3>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {new Date(plan.created_at).toLocaleDateString()}
            </span>
            <span className="text-xs text-muted-foreground">{doneCount}/{plan.items.length} done</span>
          </div>
        </div>
        <button onClick={() => onDelete(plan.id)} className="text-muted-foreground hover:text-destructive transition-colors">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Progress */}
      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Items */}
      <div className="space-y-1.5">
        {plan.items.map(item => (
          <button
            key={item.id}
            onClick={() => onToggle(plan, item.id)}
            className="flex items-center gap-2.5 w-full text-left px-2 py-1.5 rounded-lg hover:bg-secondary/40 transition-colors group"
          >
            {item.done ? (
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
            ) : (
              <Circle className="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0" />
            )}
            <span className={cn("text-sm", item.done && "line-through text-muted-foreground")}>{item.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
