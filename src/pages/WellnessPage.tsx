import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { format, formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import {
  Heart, Pill, BookOpen, Plus, X, Clock, Trash2,
  CalendarIcon, ChevronDown, ChevronUp, ArrowLeft,
  CalendarClock, History, Users, Shield, Info,
  Home, Share2, FileText, Bot, CalendarHeart, Stethoscope
} from "lucide-react";
import { WellnessBodyMap } from "@/components/wellness/WellnessBodyMap";
import { JourneyDisclaimer } from "@/components/wellness/JourneyDisclaimer";
import { JourneyHome } from "@/components/wellness/JourneyHome";
import { JourneyAppointments } from "@/components/wellness/JourneyAppointments";
import { JourneyFamilyUpdates } from "@/components/wellness/JourneyFamilyUpdates";
import { JourneySupportCalendar } from "@/components/wellness/JourneySupportCalendar";
import { JourneyLabsRecords } from "@/components/wellness/JourneyLabsRecords";
import { JourneyCompanionChat } from "@/components/wellness/JourneyCompanionChat";
import { JourneyDoctorVisit } from "@/components/wellness/JourneyDoctorVisit";
import { Link } from "react-router-dom";
import ActivationPrompt from "@/components/ActivationPrompt";

/* ─── Constants ─── */
const MOODS = [
  { emoji: "😊", label: "Great" },
  { emoji: "🙂", label: "Good" },
  { emoji: "😐", label: "Okay" },
  { emoji: "😔", label: "Low" },
  { emoji: "😢", label: "Rough" },
];

const MODIFIERS = [
  { emoji: "🤮", label: "Nausea" },
  { emoji: "😵‍💫", label: "Dizzy" },
  { emoji: "🥱", label: "Fatigue" },
  { emoji: "🤕", label: "Headache" },
];

const TABS = [
  { id: "home", icon: Home, label: "Home" },
  { id: "journal", icon: BookOpen, label: "Log" },
  { id: "meds", icon: Pill, label: "Meds" },
  { id: "doctor", icon: Stethoscope, label: "Doctor" },
  { id: "appointments", icon: CalendarIcon, label: "Appts" },
  { id: "updates", icon: Share2, label: "Updates" },
  { id: "calendar", icon: CalendarHeart, label: "Support" },
  { id: "records", icon: FileText, label: "Records" },
  { id: "chat", icon: Bot, label: "Chat" },
] as const;

type TabId = typeof TABS[number]["id"];

/* ─── Guest Privacy Banner ─── */
function GuestBanner() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div className="mx-auto max-w-lg px-4 pt-4">
      <div className="relative rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
        <button
          onClick={() => setDismissed(true)}
          className="absolute top-2 right-2 text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
        <div className="flex items-start gap-3">
          <Shield className="h-5 w-5 text-primary mt-0.5 shrink-0" />
          <div className="space-y-1 pr-4">
            <p className="text-sm font-medium text-foreground">Try it now — completely private</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Go ahead and explore. Nothing is stored or shared until you create a free account.
              Your health data stays yours — always encrypted and private.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Person Picker (authenticated only) ─── */
function PersonPicker({ userId, onSelect }: { userId: string; onSelect: (id: string, name: string) => void }) {
  const [newName, setNewName] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const queryClient = useQueryClient();

  const { data: people = [], isLoading } = useQuery({
    queryKey: ["wellness_people", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wellness_people")
        .select("*")
        .eq("user_id", userId)
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const addPerson = useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await supabase
        .from("wellness_people")
        .insert({ name, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["wellness_people"] });
      setNewName("");
      setShowAdd(false);
      onSelect(data.id, data.name);
    },
  });

  return (
    <div className="flex items-center justify-center min-h-[60vh] p-6">
      <div className="w-full max-w-sm space-y-8 text-center">
        <div>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <Heart className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Cancer Journey Companion</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Who are you tracking today?
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center">
            <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-3">
            {people.map((person: any) => (
              <Button
                key={person.id}
                variant="outline"
                className="w-full h-14 text-lg font-medium rounded-xl hover:bg-primary hover:text-primary-foreground transition-all"
                onClick={() => onSelect(person.id, person.name)}
              >
                {person.name}
              </Button>
            ))}
          </div>
        )}

        {showAdd ? (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (newName.trim()) addPerson.mutate(newName.trim());
            }}
          >
            <Input autoFocus placeholder="Enter name" value={newName} onChange={(e) => setNewName(e.target.value)} className="rounded-xl" />
            <Button type="submit" className="rounded-xl" disabled={!newName.trim() || addPerson.isPending}>Add</Button>
          </form>
        ) : (
          <Button variant="ghost" className="text-muted-foreground" onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add person
          </Button>
        )}

        <JourneyDisclaimer compact />
      </div>
    </div>
  );
}

/* ─── Medication Card ─── */
function MedicationCard({ medication, lastDose, personName }: {
  medication: any;
  lastDose: any | null;
  personName: string;
}) {
  const [now, setNow] = useState(new Date());
  const [showPastDose, setShowPastDose] = useState(false);
  const [pastDoseTime, setPastDoseTime] = useState("");
  const queryClient = useQueryClient();
  const { user } = useAuth();

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const canTake = !lastDose || (() => {
    const next = new Date(lastDose.taken_at);
    next.setHours(next.getHours() + medication.hours_between_doses);
    return now >= next;
  })();

  const timeRemaining = lastDose ? (() => {
    const next = new Date(lastDose.taken_at);
    next.setHours(next.getHours() + medication.hours_between_doses);
    if (now >= next) return null;
    const diff = next.getTime() - now.getTime();
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `${h}h ${m}m ${s}s`;
  })() : null;

  const nextDoseTime = lastDose ? (() => {
    const d = new Date(lastDose.taken_at);
    d.setHours(d.getHours() + medication.hours_between_doses);
    return d;
  })() : null;

  const logDose = useMutation({
    mutationFn: async (takenAt?: string) => {
      const { error } = await supabase.from("wellness_dose_logs").insert({
        medication_id: medication.id,
        person_id: medication.person_id,
        user_id: user!.id,
        logged_by: personName,
        ...(takenAt ? { taken_at: new Date(takenAt).toISOString() } : {}),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_dose_logs"] });
      setShowPastDose(false);
      setPastDoseTime("");
      toast.success("Dose logged ✓");
    },
  });

  const deleteMed = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("wellness_medications").delete().eq("id", medication.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_medications"] });
      queryClient.invalidateQueries({ queryKey: ["wellness_dose_logs"] });
      toast.success("Medication removed");
    },
  });

  const nowLocal = format(new Date(), "yyyy-MM-dd'T'HH:mm");

  return (
    <Card className={cn("relative overflow-hidden", canTake && "border-green-500/30")}>
      {canTake && <div className="absolute left-0 top-0 h-full w-1 bg-green-500" />}
      {!canTake && <div className="absolute left-0 top-0 h-full w-1 bg-amber-500" />}
      <CardContent className="pt-5 pb-4 pl-5 space-y-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Pill className="h-4 w-4 text-primary" />
              <h3 className="font-semibold text-foreground">{medication.name}</h3>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              Every {medication.hours_between_doses} hours
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteMed.mutate()}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        {lastDose && (
          <p className="text-xs text-muted-foreground">
            Last taken {formatDistanceToNow(new Date(lastDose.taken_at), { addSuffix: true })} by {lastDose.logged_by}
          </p>
        )}

        {nextDoseTime && (
          <div className={cn("rounded-lg p-2.5 text-center text-sm", canTake ? "bg-green-500/10" : "bg-amber-500/10")}>
            {canTake ? (
              <p className="font-medium text-green-600 dark:text-green-400">
                Next dose was due {format(nextDoseTime, "h:mm a")}
              </p>
            ) : (
              <>
                <p className="font-medium text-amber-600 dark:text-amber-400">
                  Next dose at {format(nextDoseTime, "h:mm a")}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{timeRemaining} remaining</p>
              </>
            )}
          </div>
        )}

        <Button
          className={cn("w-full rounded-xl h-10 font-semibold",
            canTake
              ? "bg-green-600 text-white hover:bg-green-700"
              : "bg-amber-500/20 text-amber-600 dark:text-amber-400 hover:bg-amber-500/30 border border-amber-500/30"
          )}
          onClick={() => logDose.mutate(undefined)}
          disabled={logDose.isPending}
        >
          {canTake ? "✓ I took this" : "Take early"}
        </Button>

        {showPastDose ? (
          <div className="flex gap-2">
            <Input type="datetime-local" value={pastDoseTime} max={nowLocal} onChange={(e) => setPastDoseTime(e.target.value)} className="text-sm rounded-xl" />
            <Button size="sm" variant="secondary" className="rounded-xl" disabled={!pastDoseTime || logDose.isPending} onClick={() => logDose.mutate(pastDoseTime)}>Log</Button>
          </div>
        ) : (
          <Button variant="ghost" size="sm" className="w-full text-xs text-muted-foreground" onClick={() => setShowPastDose(true)}>
            <CalendarClock className="h-3.5 w-3.5 mr-1" /> I took it earlier...
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

/* ─── Add Medication Form ─── */
function AddMedicationForm({ personId, personName, userId, onClose }: {
  personId: string; personName: string; userId: string; onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [hours, setHours] = useState("6");
  const [lastDose, setLastDose] = useState("");
  const queryClient = useQueryClient();

  const addMed = useMutation({
    mutationFn: async () => {
      const { data: med, error } = await supabase
        .from("wellness_medications")
        .insert({ person_id: personId, user_id: userId, name, hours_between_doses: parseFloat(hours) })
        .select()
        .single();
      if (error) throw error;
      if (lastDose) {
        await supabase.from("wellness_dose_logs").insert({
          medication_id: med.id,
          person_id: personId,
          user_id: userId,
          taken_at: new Date(lastDose).toISOString(),
          logged_by: personName,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_medications"] });
      queryClient.invalidateQueries({ queryKey: ["wellness_dose_logs"] });
      onClose();
      toast.success("Medication added");
    },
  });

  const nowLocal = format(new Date(), "yyyy-MM-dd'T'HH:mm");

  return (
    <Card>
      <CardContent className="pt-5 pb-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-foreground">Add Medication</h3>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (name.trim() && hours) addMed.mutate(); }}>
          <div className="space-y-2">
            <Label className="text-sm">Medication name</Label>
            <Input autoFocus placeholder="e.g. Ibuprofen" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl" />
          </div>
          <div className="space-y-2">
            <Label className="text-sm">Hours between doses</Label>
            <Input type="number" min="0.5" step="0.5" placeholder="6" value={hours} onChange={(e) => setHours(e.target.value)} className="rounded-xl" />
          </div>
          <div className="space-y-2">
            <Label className="text-sm">Last dose taken (optional)</Label>
            <Input type="datetime-local" value={lastDose} max={nowLocal} onChange={(e) => setLastDose(e.target.value)} className="rounded-xl" />
            <p className="text-xs text-muted-foreground">Set this to start the countdown timer</p>
          </div>
          <Button type="submit" className="w-full rounded-xl h-11 font-semibold" disabled={!name.trim() || !hours || addMed.isPending}>
            <Plus className="h-4 w-4 mr-1" /> Add Medication
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/* ─── Dose History ─── */
function DoseHistoryPanel({ personId }: { personId: string }) {
  const { data: logs = [] } = useQuery({
    queryKey: ["wellness_dose_logs", "history", personId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wellness_dose_logs")
        .select("*, wellness_medications(name)")
        .eq("person_id", personId)
        .order("taken_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
  });

  if (logs.length === 0) {
    return (
      <Card className="py-8 text-center text-muted-foreground">
        <History className="mx-auto h-8 w-8 mb-2 opacity-50" />
        <p className="text-sm">No doses logged yet</p>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="pt-5 pb-4 space-y-2">
        <h3 className="font-semibold text-foreground flex items-center gap-2 mb-3">
          <History className="h-4 w-4 text-primary" /> Recent Doses
        </h3>
        {logs.map((log: any) => (
          <div key={log.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm">
            <span className="font-medium text-foreground">{log.wellness_medications?.name ?? "Unknown"}</span>
            <span className="text-xs text-muted-foreground">
              {format(new Date(log.taken_at), "MMM d, h:mm a")} · {log.logged_by}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/* ─── Guest Journal Tab (local-only, no DB) ─── */
function GuestJournalTab({ onSaveAttempt }: { onSaveAttempt: () => void }) {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [selectedModifiers, setSelectedModifiers] = useState<string[]>([]);
  const [selectedBodyParts, setSelectedBodyParts] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const toggleModifier = (emoji: string) => {
    setSelectedModifiers((prev) =>
      prev.includes(emoji) ? prev.filter((m) => m !== emoji) : [...prev, emoji]
    );
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="pt-5 pb-4 space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">How are you feeling?</p>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="text-xs gap-1.5 rounded-lg">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  {format(selectedDate, "MMM d, yyyy")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(d) => d && setSelectedDate(d)}
                  disabled={(date) => date > new Date()}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex justify-between gap-2">
            {MOODS.map((m) => (
              <button
                key={m.emoji}
                onClick={() => setSelectedMood(m.emoji)}
                className={cn(
                  "flex-1 flex flex-col items-center gap-1.5 rounded-xl border p-3 transition-all duration-200",
                  selectedMood === m.emoji
                    ? "bg-primary/10 border-primary/30 ring-2 ring-primary/20 scale-105 shadow-md"
                    : "border-border bg-card hover:bg-muted/50"
                )}
              >
                <span className="text-2xl">{m.emoji}</span>
                <span className="text-[11px] font-medium text-muted-foreground">{m.label}</span>
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Extras (optional)</p>
            <div className="flex flex-wrap gap-2">
              {MODIFIERS.map((m) => (
                <button
                  key={m.emoji}
                  onClick={() => toggleModifier(m.emoji)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-xl border px-3 py-2 transition-all text-sm",
                    selectedModifiers.includes(m.emoji)
                      ? "bg-primary/10 border-primary/30 ring-1 ring-primary/20"
                      : "border-border bg-card hover:bg-muted/50"
                  )}
                >
                  <span className="text-lg">{m.emoji}</span>
                  <span className="font-medium text-xs">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Where does it hurt? (tap areas)</p>
            <WellnessBodyMap
              selected={selectedBodyParts}
              onToggle={(part) =>
                setSelectedBodyParts((prev) =>
                  prev.includes(part) ? prev.filter((p) => p !== part) : [...prev, part]
                )
              }
            />
          </div>

          <Textarea
            placeholder="What's on your mind? (optional)"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            className="resize-none rounded-xl"
          />

          <Button
            className="w-full rounded-xl h-11 font-semibold"
            disabled={!selectedMood}
            onClick={onSaveAttempt}
          >
            Save Entry
          </Button>
        </CardContent>
      </Card>

      <JourneyDisclaimer compact />
    </div>
  );
}

/* ─── Journal Tab (authenticated) ─── */
function JournalTab({ personId, userId }: { personId: string; userId: string }) {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [selectedModifiers, setSelectedModifiers] = useState<string[]>([]);
  const [selectedBodyParts, setSelectedBodyParts] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: entries = [] } = useQuery({
    queryKey: ["wellness_journal_entries", personId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wellness_journal_entries")
        .select("*")
        .eq("person_id", personId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const saveEntry = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("wellness_journal_entries").insert({
        person_id: personId,
        user_id: userId,
        mood: selectedMood!,
        body: body.trim(),
        modifiers: selectedModifiers,
        body_parts: selectedBodyParts,
        created_at: selectedDate.toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_journal_entries", personId] });
      setSelectedMood(null);
      setSelectedModifiers([]);
      setSelectedBodyParts([]);
      setBody("");
      setSelectedDate(new Date());
      toast.success("Entry saved ✨");
    },
  });

  const toggleModifier = (emoji: string) => {
    setSelectedModifiers((prev) =>
      prev.includes(emoji) ? prev.filter((m) => m !== emoji) : [...prev, emoji]
    );
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="pt-5 pb-4 space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">How are you feeling?</p>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="text-xs gap-1.5 rounded-lg">
                  <CalendarIcon className="h-3.5 w-3.5" />
                  {format(selectedDate, "MMM d, yyyy")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(d) => d && setSelectedDate(d)}
                  disabled={(date) => date > new Date()}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex justify-between gap-2">
            {MOODS.map((m) => (
              <button
                key={m.emoji}
                onClick={() => setSelectedMood(m.emoji)}
                className={cn(
                  "flex-1 flex flex-col items-center gap-1.5 rounded-xl border p-3 transition-all duration-200",
                  selectedMood === m.emoji
                    ? "bg-primary/10 border-primary/30 ring-2 ring-primary/20 scale-105 shadow-md"
                    : "border-border bg-card hover:bg-muted/50"
                )}
              >
                <span className="text-2xl">{m.emoji}</span>
                <span className="text-[11px] font-medium text-muted-foreground">{m.label}</span>
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Extras (optional)</p>
            <div className="flex flex-wrap gap-2">
              {MODIFIERS.map((m) => (
                <button
                  key={m.emoji}
                  onClick={() => toggleModifier(m.emoji)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-xl border px-3 py-2 transition-all text-sm",
                    selectedModifiers.includes(m.emoji)
                      ? "bg-primary/10 border-primary/30 ring-1 ring-primary/20"
                      : "border-border bg-card hover:bg-muted/50"
                  )}
                >
                  <span className="text-lg">{m.emoji}</span>
                  <span className="font-medium text-xs">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Where does it hurt? (tap areas)</p>
            <WellnessBodyMap
              selected={selectedBodyParts}
              onToggle={(part) =>
                setSelectedBodyParts((prev) =>
                  prev.includes(part) ? prev.filter((p) => p !== part) : [...prev, part]
                )
              }
            />
          </div>

          <Textarea
            placeholder="What's on your mind? (optional)"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            className="resize-none rounded-xl"
          />

          <Button
            className="w-full rounded-xl h-11 font-semibold"
            disabled={!selectedMood || saveEntry.isPending}
            onClick={() => saveEntry.mutate()}
          >
            {saveEntry.isPending ? "Saving…" : "Save Entry"}
          </Button>
        </CardContent>
      </Card>

      {entries.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Past Entries</h2>
          {entries.map((entry: any) => {
            const mood = MOODS.find((m) => m.emoji === entry.mood) ?? MOODS[2];
            const isExpanded = expandedId === entry.id;
            const modifiers = (entry.modifiers || []) as string[];
            const bodyParts = (entry.body_parts || []) as string[];
            return (
              <Card key={entry.id} className="overflow-hidden hover:shadow-md transition-shadow">
                <button
                  onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                  className="w-full flex items-center justify-between p-4 text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center h-10 w-10 rounded-xl bg-primary/10">
                      <span className="text-xl">{entry.mood}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="font-medium text-sm text-foreground">{mood.label}</p>
                        {modifiers.length > 0 && <span className="text-sm">{modifiers.join(" ")}</span>}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(entry.created_at), "MMM d, yyyy · h:mm a")}
                      </p>
                      {bodyParts.length > 0 && (
                        <p className="text-[11px] text-muted-foreground mt-0.5">Pain: {bodyParts.join(", ")}</p>
                      )}
                    </div>
                  </div>
                  {entry.body && (isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />)}
                </button>
                {isExpanded && entry.body && (
                  <div className="px-4 pb-4 text-sm text-foreground/80 whitespace-pre-wrap border-t border-border pt-3">
                    {entry.body}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <JourneyDisclaimer compact />
    </div>
  );
}

/* ─── Meds Tab ─── */
function MedsTab({ personId, personName, userId }: { personId: string; personName: string; userId: string }) {
  const [showAdd, setShowAdd] = useState(false);
  const queryClient = useQueryClient();

  const { data: medications = [] } = useQuery({
    queryKey: ["wellness_medications", personId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wellness_medications")
        .select("*")
        .eq("person_id", personId)
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const { data: doseLogs = [] } = useQuery({
    queryKey: ["wellness_dose_logs", personId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wellness_dose_logs")
        .select("*")
        .eq("person_id", personId)
        .order("taken_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("wellness-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "wellness_dose_logs" }, () => {
        queryClient.invalidateQueries({ queryKey: ["wellness_dose_logs"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "wellness_medications" }, () => {
        queryClient.invalidateQueries({ queryKey: ["wellness_medications"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  const getLastDose = (medicationId: string) => doseLogs.find((log: any) => log.medication_id === medicationId) ?? null;

  return (
    <div className="space-y-4">
      {medications.map((med: any) => (
        <MedicationCard key={med.id} medication={med} lastDose={getLastDose(med.id)} personName={personName} />
      ))}

      {medications.length === 0 && !showAdd && (
        <Card className="py-12 text-center">
          <Pill className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="font-medium text-muted-foreground">No medications yet</p>
          <p className="text-sm text-muted-foreground mt-1">Add your first medication below</p>
        </Card>
      )}

      {showAdd ? (
        <AddMedicationForm personId={personId} personName={personName} userId={userId} onClose={() => setShowAdd(false)} />
      ) : (
        <Button variant="outline" className="w-full rounded-xl h-11 font-semibold" onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4 mr-1" /> Add Medication
        </Button>
      )}

      <DoseHistoryPanel personId={personId} />
    </div>
  );
}

/* ─── Bottom Navigation ─── */
function BottomNav({ active, onChange }: { active: TabId; onChange: (tab: TabId) => void }) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 border-t bg-card/95 backdrop-blur-sm safe-area-pb">
      <div className="mx-auto max-w-lg">
        <div className="overflow-x-auto scrollbar-hide">
          <div className="flex justify-between px-1 py-1.5 min-w-max">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = active === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onChange(tab.id)}
                  title={tab.label}
                  className={cn(
                    "flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-all min-w-[52px]",
                    isActive
                      ? "text-primary bg-primary/10"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-[10px] font-medium">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}

/* ─── Main Page ─── */
export default function WellnessPage() {
  usePageTitle("Cancer Journey Companion");
  const { user } = useAuth();
  const [personId, setPersonId] = useState<string | null>(() => localStorage.getItem("wellness-person-id"));
  const [personName, setPersonName] = useState(() => localStorage.getItem("wellness-person-name") || "");
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [showActivation, setShowActivation] = useState(false);

  const isGuest = !user;

  const handleSelectPerson = (id: string, name: string) => {
    setPersonId(id);
    setPersonName(name);
    localStorage.setItem("wellness-person-id", id);
    localStorage.setItem("wellness-person-name", name);
  };

  const handleSwitchPerson = () => {
    setPersonId(null);
    setPersonName("");
    localStorage.removeItem("wellness-person-id");
    localStorage.removeItem("wellness-person-name");
  };

  const handleGuestSaveAttempt = () => {
    setShowActivation(true);
  };

  // Guest experience
  if (isGuest) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <header className="sticky top-0 z-10 border-b bg-card/90 backdrop-blur-sm">
          <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Heart className="h-5 w-5 text-primary" />
              <div>
                <h1 className="text-lg font-bold text-foreground">Cancer Journey Companion</h1>
                <p className="text-[10px] text-muted-foreground -mt-0.5">by Glass AI™</p>
              </div>
            </div>
            <Button variant="outline" size="sm" className="text-xs gap-1.5" onClick={() => setShowActivation(true)}>
              <Shield className="h-3.5 w-3.5" />
              Save my data
            </Button>
          </div>
        </header>

        <GuestBanner />

        <main className="mx-auto max-w-lg px-4 py-6">
          <GuestJournalTab onSaveAttempt={handleGuestSaveAttempt} />
        </main>

        {/* Guest bottom nav — limited tabs */}
        <nav className="fixed bottom-0 left-0 right-0 z-20 border-t bg-card/95 backdrop-blur-sm">
          <div className="mx-auto max-w-lg flex justify-around px-2 py-2">
            {[
              { id: "journal", icon: BookOpen, label: "Log" },
              { id: "meds", icon: Pill, label: "Meds" },
              { id: "chat", icon: Bot, label: "Chat" },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={handleGuestSaveAttempt}
                  title={tab.label}
                  className="flex flex-col items-center gap-0.5 px-4 py-1.5 text-muted-foreground hover:text-foreground"
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span className="text-[10px] font-medium">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <ActivationPrompt
          open={showActivation}
          onClose={() => setShowActivation(false)}
          feature="Journey Companion"
        />
      </div>
    );
  }

  // Authenticated but no person selected
  if (!personId) {
    return <PersonPicker userId={user.id} onSelect={handleSelectPerson} />;
  }

  // Full authenticated experience
  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-10 border-b bg-card/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Heart className="h-5 w-5 text-primary" />
            <div>
              <h1 className="text-lg font-bold text-foreground">{personName}'s Journey</h1>
              <p className="text-[10px] text-muted-foreground -mt-0.5">Cancer Journey Companion · Glass AI™</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={handleSwitchPerson} className="text-muted-foreground hover:text-foreground">
            <Users className="h-4 w-4 mr-1" /> Switch
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-6">
        {activeTab === "home" && <JourneyHome personId={personId} personName={personName} onNavigate={(tab) => setActiveTab(tab as TabId)} />}
        {activeTab === "journal" && <JournalTab personId={personId} userId={user.id} />}
        {activeTab === "meds" && <MedsTab personId={personId} personName={personName} userId={user.id} />}
        {activeTab === "doctor" && <JourneyDoctorVisit personId={personId} userId={user.id} />}
        {activeTab === "appointments" && <JourneyAppointments personId={personId} userId={user.id} />}
        {activeTab === "updates" && <JourneyFamilyUpdates personId={personId} userId={user.id} />}
        {activeTab === "calendar" && <JourneySupportCalendar personId={personId} userId={user.id} />}
        {activeTab === "records" && <JourneyLabsRecords personId={personId} userId={user.id} />}
        {activeTab === "chat" && <JourneyCompanionChat personId={personId} userId={user.id} />}
      </main>

      <BottomNav active={activeTab} onChange={setActiveTab} />
    </div>
  );
}
