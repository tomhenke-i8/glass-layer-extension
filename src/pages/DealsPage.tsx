import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, DollarSign, Calendar, GripVertical, Trophy, XCircle } from "lucide-react";
import { format } from "date-fns";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PersonaGate } from "@/components/PersonaGate";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useDroppable } from "@dnd-kit/core";

const STAGES = [
  { key: "lead", label: "Lead", color: "bg-muted" },
  { key: "outreach_sent", label: "Outreach Sent", color: "bg-sky-500/10 text-sky-400" },
  { key: "audit_delivered", label: "Audit Delivered", color: "bg-cyan-500/10 text-cyan-400" },
  { key: "meeting_set", label: "Meeting Set", color: "bg-blue-500/10 text-blue-400" },
  { key: "proposal", label: "Proposal", color: "bg-amber-500/10 text-amber-400" },
  { key: "negotiation", label: "Negotiation", color: "bg-purple-500/10 text-purple-400" },
  { key: "won", label: "Won", color: "bg-green-500/10 text-green-400" },
  { key: "lost", label: "Lost", color: "bg-destructive/10 text-destructive" },
];

function DroppableColumn({ stageKey, children }: { stageKey: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: stageKey });
  return (
    <div
      ref={setNodeRef}
      className={`rounded-xl border border-border/50 bg-card/50 p-3 space-y-2 min-h-[200px] transition-colors ${
        isOver ? "border-primary/50 bg-primary/5" : ""
      }`}
    >
      {children}
    </div>
  );
}

function DealCard({ deal, isDragOverlay }: { deal: any; isDragOverlay?: boolean }) {
  return (
    <Card className={`transition-all ${isDragOverlay ? "shadow-xl ring-2 ring-primary/40 rotate-2 scale-105" : "hover:border-primary/30"}`}>
      <CardContent className="p-3 space-y-1">
        <div className="flex items-center gap-1.5">
          <GripVertical className="h-3 w-3 text-muted-foreground/50 shrink-0" />
          <p className="font-medium text-sm truncate">{deal.title}</p>
        </div>
        {deal.contacts && (
          <p className="text-xs text-muted-foreground truncate pl-4">
            {deal.contacts.first_name} {deal.contacts.last_name}
          </p>
        )}
        {deal.companies && (
          <p className="text-xs text-muted-foreground truncate pl-4">{deal.companies.name}</p>
        )}
        {deal.value_cents > 0 && (
          <div className="flex items-center gap-1 text-xs text-primary pl-4">
            <DollarSign className="h-3 w-3" />
            {(deal.value_cents / 100).toLocaleString()}
          </div>
        )}
        {deal.expected_close_date && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground pl-4">
            <Calendar className="h-3 w-3" />
            {format(new Date(deal.expected_close_date), "MMM d")}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function DraggableDealCard({ deal }: { deal: any }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    data: { deal },
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
    cursor: "grab",
  };
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <DealCard deal={deal} />
    </div>
  );
}

export default function DealsPage() {
  usePageTitle("Deals Pipeline");
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [activeDeal, setActiveDeal] = useState<any>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const { data: deals = [], isLoading } = useQuery({
    queryKey: ["deals", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deals")
        .select("*, contacts(first_name, last_name, email), companies(name)")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: contacts = [] } = useQuery({
    queryKey: ["contacts", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("contacts").select("id, first_name, last_name, email").order("first_name");
      return data || [];
    },
    enabled: !!user,
  });

  const { data: companies = [] } = useQuery({
    queryKey: ["companies", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("companies").select("id, name").order("name");
      return data || [];
    },
    enabled: !!user,
  });

  const updateStage = useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: string }) => {
      const updates: any = { stage };
      if (stage === "won") updates.won_at = new Date().toISOString();
      if (stage === "lost") updates.lost_at = new Date().toISOString();
      const { error } = await supabase.from("deals").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deals"] });
      toast.success("Deal updated");
    },
  });

  const addDeal = useMutation({
    mutationFn: async (vals: any) => {
      const { error } = await supabase.from("deals").insert({
        user_id: user!.id,
        title: vals.title,
        contact_id: vals.contact_id || null,
        company_id: vals.company_id || null,
        stage: vals.stage || "lead",
        value_cents: Math.round((parseFloat(vals.value) || 0) * 100),
        expected_close_date: vals.expected_close_date || null,
        notes: vals.notes,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deals"] });
      setShowAdd(false);
      toast.success("Deal created");
    },
    onError: (e) => toast.error(e.message),
  });

  const totalPipeline = deals
    .filter((d: any) => !["won", "lost"].includes(d.stage))
    .reduce((sum: number, d: any) => sum + (d.value_cents || 0), 0);
  const totalWon = deals
    .filter((d: any) => d.stage === "won")
    .reduce((sum: number, d: any) => sum + (d.value_cents || 0), 0);

  const handleDragStart = (event: DragStartEvent) => {
    const deal = deals.find((d: any) => d.id === event.active.id);
    setActiveDeal(deal || null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDeal(null);
    const { active, over } = event;
    if (!over) return;
    const dealId = active.id as string;
    const targetStage = over.id as string;
    const currentDeal = deals.find((d: any) => d.id === dealId);
    if (currentDeal && currentDeal.stage !== targetStage && STAGES.some(s => s.key === targetStage)) {
      updateStage.mutate({ id: dealId, stage: targetStage });
    }
  };

  return (
    <PersonaGate requiredPersona="professional" featureLabel="Deals Pipeline">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Deals Pipeline</h1>
            <p className="text-muted-foreground">
              Pipeline: ${(totalPipeline / 100).toLocaleString()} · Won: ${(totalWon / 100).toLocaleString()}
            </p>
          </div>
          <DealFormDialog
            open={showAdd}
            onOpenChange={setShowAdd}
            contacts={contacts}
            companies={companies}
            onSubmit={(v: any) => addDeal.mutate(v)}
            isPending={addDeal.isPending}
          />
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-muted-foreground">Loading pipeline…</div>
        ) : deals.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-16 text-center space-y-4">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                <DollarSign className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">No deals yet</h3>
                <p className="text-muted-foreground text-sm max-w-md mx-auto mt-1">
                  Create your first deal to start tracking your pipeline. Deals can also be auto-created from bookings and campaign replies.
                </p>
              </div>
              <Button onClick={() => setShowAdd(true)} className="gap-2">
                <Plus className="h-4 w-4" /> Create Your First Deal
              </Button>
            </CardContent>
          </Card>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 min-h-[400px]">
              {STAGES.map((stage) => {
                const stageDeals = deals.filter((d: any) => d.stage === stage.key);
                const stageTotal = stageDeals.reduce((s: number, d: any) => s + (d.value_cents || 0), 0);
                return (
                  <DroppableColumn key={stage.key} stageKey={stage.key}>
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="secondary" className={stage.color}>
                        {stage.label}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{stageDeals.length}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">${(stageTotal / 100).toLocaleString()}</p>
                    {stageDeals.map((deal: any) => (
                      <DraggableDealCard key={deal.id} deal={deal} />
                    ))}
                  </DroppableColumn>
                );
              })}
            </div>
            <DragOverlay>
              {activeDeal ? <DealCard deal={activeDeal} isDragOverlay /> : null}
            </DragOverlay>
          </DndContext>
        )}
      </div>
    </PersonaGate>
  );
}

function DealFormDialog({ open, onOpenChange, contacts, companies, onSubmit, isPending }: any) {
  const [form, setForm] = useState({ title: "", contact_id: "", company_id: "", stage: "lead", value: "", expected_close_date: "", notes: "" });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button><Plus className="h-4 w-4 mr-1" /> New Deal</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Deal</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
            setForm({ title: "", contact_id: "", company_id: "", stage: "lead", value: "", expected_close_date: "", notes: "" });
          }}
        >
          <div><Label>Deal Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="e.g. Acme Corp - Enterprise Plan" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Contact</Label>
              <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.contact_id} onChange={(e) => setForm({ ...form, contact_id: e.target.value })}>
                <option value="">None</option>
                {contacts.map((c: any) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>)}
              </select>
            </div>
            <div>
              <Label>Company</Label>
              <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.company_id} onChange={(e) => setForm({ ...form, company_id: e.target.value })}>
                <option value="">None</option>
                {companies.map((co: any) => <option key={co.id} value={co.id}>{co.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Stage</Label>
              <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>
                {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </div>
            <div><Label>Value ($)</Label><Input type="number" step="0.01" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="0.00" /></div>
          </div>
          <div><Label>Expected Close Date</Label><Input type="date" value={form.expected_close_date} onChange={(e) => setForm({ ...form, expected_close_date: e.target.value })} /></div>
          <div><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
          <Button type="submit" className="w-full" disabled={isPending}>{isPending ? "Creating..." : "Create Deal"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
