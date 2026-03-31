import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { format } from "date-fns";
import { Heart, Pill, CalendarIcon, ChevronRight } from "lucide-react";
import { JourneyDisclaimer } from "./JourneyDisclaimer";

const MOODS: Record<string, string> = {
  "😊": "Great", "🙂": "Good", "😐": "Okay", "😔": "Low", "😢": "Rough",
};

export function JourneyHome({ personId, personName, onNavigate }: {
  personId: string;
  personName: string;
  onNavigate?: (tab: string) => void;
}) {
  const today = format(new Date(), "yyyy-MM-dd");

  const { data: todayEntry } = useQuery({
    queryKey: ["wellness_journal_today", personId, today],
    queryFn: async () => {
      const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
      const { data } = await supabase
        .from("wellness_journal_entries")
        .select("*")
        .eq("person_id", personId)
        .gte("created_at", startOfDay.toISOString())
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const { data: meds = [] } = useQuery({
    queryKey: ["wellness_medications", personId],
    queryFn: async () => {
      const { data } = await supabase
        .from("wellness_medications")
        .select("*")
        .eq("person_id", personId);
      return data ?? [];
    },
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ["wellness_appointments_upcoming", personId],
    queryFn: async () => {
      const { data } = await supabase
        .from("wellness_appointments")
        .select("*")
        .eq("person_id", personId)
        .gte("scheduled_at", new Date().toISOString())
        .order("scheduled_at")
        .limit(3);
      return data ?? [];
    },
  });

  return (
    <div className="space-y-5">
      <div className="text-center py-2">
        <p className="text-sm text-muted-foreground">
          {format(new Date(), "EEEE, MMMM d")}
        </p>
        <h2 className="text-xl font-bold text-foreground mt-1">
          Hi {personName} 💙
        </h2>
      </div>

      {/* Today's Mood — clickable */}
      <Card
        className="cursor-pointer hover:border-primary/30 transition-colors group"
        onClick={() => onNavigate?.("journal")}
      >
        <CardContent className="pt-5 pb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-primary" />
              <h3 className="font-semibold text-sm text-foreground">Today's Check-in</h3>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </div>
          {todayEntry ? (
            <div className="flex items-center gap-3">
              <span className="text-3xl">{todayEntry.mood}</span>
              <div>
                <p className="font-medium text-foreground">{MOODS[todayEntry.mood] ?? "Logged"}</p>
                <p className="text-xs text-muted-foreground">
                  {format(new Date(todayEntry.created_at), "h:mm a")}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">You haven't logged today yet. Tap here to check in.</p>
          )}
        </CardContent>
      </Card>

      {/* Medications summary — clickable */}
      <Card
        className="cursor-pointer hover:border-primary/30 transition-colors group"
        onClick={() => onNavigate?.("meds")}
      >
        <CardContent className="pt-5 pb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Pill className="h-4 w-4 text-primary" />
              <h3 className="font-semibold text-sm text-foreground">Medications</h3>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </div>
          {meds.length > 0 ? (
            <p className="text-sm text-muted-foreground">
              Tracking <strong>{meds.length}</strong> medication{meds.length !== 1 ? "s" : ""}. Tap to see timers.
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">No medications added yet. Tap to add one.</p>
          )}
        </CardContent>
      </Card>

      {/* Upcoming appointments — clickable */}
      <Card
        className="cursor-pointer hover:border-primary/30 transition-colors group"
        onClick={() => onNavigate?.("appointments")}
      >
        <CardContent className="pt-5 pb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-primary" />
              <h3 className="font-semibold text-sm text-foreground">Upcoming</h3>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </div>
          {appointments.length > 0 ? (
            <div className="space-y-2">
              {appointments.map((apt: any) => (
                <div key={apt.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-foreground">{apt.title}</p>
                    <p className="text-xs text-muted-foreground">{apt.appointment_type}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(apt.scheduled_at), "MMM d, h:mm a")}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No upcoming appointments. Tap to schedule one.</p>
          )}
        </CardContent>
      </Card>

      <JourneyDisclaimer compact />
    </div>
  );
}