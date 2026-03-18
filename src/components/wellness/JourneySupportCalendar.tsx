import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { format, isSameDay, startOfMonth, endOfMonth } from "date-fns";
import { Plus, X, Check, XCircle, Copy, CalendarHeart } from "lucide-react";
import { toast } from "sonner";

export function JourneySupportCalendar({ personId, userId }: { personId: string; userId: string }) {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showSignup, setShowSignup] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const queryClient = useQueryClient();

  const { data: entries = [] } = useQuery({
    queryKey: ["wellness_support_calendar", personId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wellness_support_calendar")
        .select("*")
        .eq("person_id", personId)
        .order("scheduled_date");
      if (error) throw error;
      return data;
    },
  });

  const addEntry = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("wellness_support_calendar").insert({
        person_id: personId,
        user_id: userId,
        scheduled_date: format(selectedDate, "yyyy-MM-dd"),
        supporter_name: name.trim(),
        description: description.trim(),
        notes: notes.trim() || null,
        status: "pending",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_support_calendar"] });
      setName(""); setDescription(""); setNotes(""); setShowSignup(false);
      toast.success("Support scheduled 💙");
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("wellness_support_calendar").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_support_calendar"] });
    },
  });

  const datesWithEntries = entries.map((e: any) => new Date(e.scheduled_date + "T00:00:00"));
  const selectedEntries = entries.filter((e: any) => isSameDay(new Date(e.scheduled_date + "T00:00:00"), selectedDate));

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-5 pb-4">
          <h3 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2">
            <CalendarHeart className="h-4 w-4 text-primary" /> Support Calendar
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            Family & friends can sign up to bring meals, run errands, or send support on specific days.
          </p>
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(d) => d && setSelectedDate(d)}
            className="p-3 pointer-events-auto mx-auto"
            modifiers={{ hasSupport: datesWithEntries }}
            modifiersClassNames={{ hasSupport: "bg-primary/20 font-bold text-primary" }}
          />
        </CardContent>
      </Card>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground">
          {format(selectedDate, "EEEE, MMMM d")}
        </h3>

        {selectedEntries.map((entry: any) => (
          <Card key={entry.id}>
            <CardContent className="py-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-sm text-foreground">{entry.supporter_name}</p>
                  <p className="text-xs text-muted-foreground">{entry.description}</p>
                  {entry.notes && <p className="text-xs text-muted-foreground mt-1 italic">{entry.notes}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <Badge variant={entry.status === "approved" ? "default" : entry.status === "declined" ? "destructive" : "outline"} className="text-[10px]">
                    {entry.status}
                  </Badge>
                  {entry.status === "pending" && (
                    <>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-green-500" onClick={() => updateStatus.mutate({ id: entry.id, status: "approved" })}>
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => updateStatus.mutate({ id: entry.id, status: "declined" })}>
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {selectedEntries.length === 0 && (
          <p className="text-xs text-muted-foreground">No support scheduled for this day.</p>
        )}
      </div>

      {showSignup ? (
        <Card>
          <CardContent className="pt-5 pb-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Sign Up to Help</h3>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowSignup(false)}><X className="h-4 w-4" /></Button>
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Your name</Label>
              <Input placeholder="e.g. Aunt Sarah" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm">What are you bringing/doing?</Label>
              <Input placeholder="e.g. Uber Eats from Chipotle" value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Note (optional)</Label>
              <Input placeholder="e.g. Will arrive around 6pm" value={notes} onChange={(e) => setNotes(e.target.value)} className="rounded-xl" />
            </div>
            <Button className="w-full rounded-xl h-11 font-semibold" disabled={!name.trim() || !description.trim() || addEntry.isPending} onClick={() => addEntry.mutate()}>
              Sign Up for {format(selectedDate, "MMM d")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Button variant="outline" className="w-full rounded-xl h-11 font-semibold" onClick={() => setShowSignup(true)}>
          <Plus className="h-4 w-4 mr-1" /> Sign Up to Help
        </Button>
      )}
    </div>
  );
}
