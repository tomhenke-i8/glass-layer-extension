import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { Plus, X, CalendarIcon, Trash2, Download } from "lucide-react";
import { toast } from "sonner";

const APPOINTMENT_TYPES = [
  "Chemo", "Blood Draw", "Scan", "Refill", "Follow-Up", "Surgery", "Radiation", "Therapy", "General",
];

export function JourneyAppointments({ personId, userId }: { personId: string; userId: string }) {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("General");
  const [datetime, setDatetime] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const queryClient = useQueryClient();

  const { data: appointments = [] } = useQuery({
    queryKey: ["wellness_appointments", personId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wellness_appointments")
        .select("*")
        .eq("person_id", personId)
        .order("scheduled_at");
      if (error) throw error;
      return data;
    },
  });

  const addAppointment = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("wellness_appointments").insert({
        person_id: personId,
        user_id: userId,
        title: title.trim(),
        appointment_type: type,
        scheduled_at: new Date(datetime).toISOString(),
        location: location.trim() || null,
        notes: notes.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_appointments"] });
      setTitle(""); setType("General"); setDatetime(""); setLocation(""); setNotes("");
      setShowAdd(false);
      toast.success("Appointment added");
    },
  });

  const deleteAppointment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("wellness_appointments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_appointments"] });
      toast.success("Appointment removed");
    },
  });

  const exportToCalendar = (apt: any) => {
    const start = new Date(apt.scheduled_at);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT",
      `DTSTART:${start.toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
      `DTEND:${end.toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
      `SUMMARY:${apt.title}`,
      apt.location ? `LOCATION:${apt.location}` : "",
      apt.notes ? `DESCRIPTION:${apt.notes}` : "",
      "END:VEVENT", "END:VCALENDAR",
    ].filter(Boolean).join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${apt.title.replace(/\s+/g, "-")}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const now = new Date();
  const upcoming = appointments.filter((a: any) => new Date(a.scheduled_at) >= now);
  const past = appointments.filter((a: any) => new Date(a.scheduled_at) < now);

  return (
    <div className="space-y-4">
      {showAdd ? (
        <Card>
          <CardContent className="pt-5 pb-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">New Appointment</h3>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowAdd(false)}><X className="h-4 w-4" /></Button>
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Title</Label>
              <Input placeholder="e.g. Oncology Follow-Up" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {APPOINTMENT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Date & Time</Label>
              <Input type="datetime-local" value={datetime} onChange={(e) => setDatetime(e.target.value)} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Location (optional)</Label>
              <Input placeholder="e.g. Memorial Hospital" value={location} onChange={(e) => setLocation(e.target.value)} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Notes (optional)</Label>
              <Textarea placeholder="Questions to ask, things to bring..." value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="resize-none rounded-xl" />
            </div>
            <Button className="w-full rounded-xl h-11 font-semibold" disabled={!title.trim() || !datetime || addAppointment.isPending} onClick={() => addAppointment.mutate()}>
              <Plus className="h-4 w-4 mr-1" /> Add Appointment
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Button variant="outline" className="w-full rounded-xl h-11 font-semibold" onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4 mr-1" /> Add Appointment
        </Button>
      )}

      {upcoming.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Upcoming</h2>
          {upcoming.map((apt: any) => (
            <Card key={apt.id}>
              <CardContent className="pt-4 pb-3 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-foreground">{apt.title}</p>
                    <p className="text-xs text-muted-foreground">{apt.appointment_type} · {format(new Date(apt.scheduled_at), "MMM d, yyyy 'at' h:mm a")}</p>
                    {apt.location && <p className="text-xs text-muted-foreground mt-0.5">📍 {apt.location}</p>}
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => exportToCalendar(apt)}>
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteAppointment.mutate(apt.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {apt.notes && <p className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-2">{apt.notes}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {past.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground">Past</h2>
          {past.reverse().slice(0, 5).map((apt: any) => (
            <Card key={apt.id} className="opacity-60">
              <CardContent className="py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">{apt.title}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(apt.scheduled_at), "MMM d, yyyy")}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteAppointment.mutate(apt.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {appointments.length === 0 && !showAdd && (
        <Card className="py-12 text-center">
          <CalendarIcon className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="font-medium text-muted-foreground">No appointments yet</p>
          <p className="text-sm text-muted-foreground mt-1">Add your first appointment above</p>
        </Card>
      )}
    </div>
  );
}
