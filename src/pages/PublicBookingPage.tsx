import { useState, useEffect, useMemo } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Clock, CheckCircle, User, Building2, Mail, Phone, ChevronLeft, Loader2, Download, Users } from "lucide-react";
import { format, addDays, startOfDay, parse, setHours, setMinutes, isBefore, isAfter } from "date-fns";

interface BookingPageData {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  buffer_minutes: number;
  user_id: string;
}

interface AvailabilitySlot {
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export default function PublicBookingPage() {
  const { slug } = useParams();
  const [pageData, setPageData] = useState<BookingPageData | null>(null);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<Date | null>(null);
  const [existingBookings, setExistingBookings] = useState<{ start: Date; end: Date }[]>([]);
  const [calendarBusy, setCalendarBusy] = useState<{ start: Date; end: Date }[]>([]);
  const [step, setStep] = useState<"date" | "time" | "details" | "confirmed">("date");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    notes: "",
    additionalAttendees: "",
  });

  useEffect(() => {
    fetchBookingPage();
  }, [slug]);

  useEffect(() => {
    if (selectedDate && pageData) {
      fetchExistingBookings(selectedDate);
    }
  }, [selectedDate, pageData]);

  const fetchBookingPage = async () => {
    try {
      const { data: page, error } = await supabase
        .from("booking_pages")
        .select("*")
        .eq("slug", slug)
        .eq("is_active", true)
        .single();

      if (error) throw error;
      setPageData(page);

      const { data: slots } = await supabase
        .from("booking_availability")
        .select("*")
        .eq("booking_page_id", page.id);

      setAvailability(slots || []);
    } catch {
      toast.error("Booking page not found");
    } finally {
      setLoading(false);
    }
  };

  const fetchExistingBookings = async (date: Date) => {
    if (!pageData) return;
    const dayStart = startOfDay(date);
    const dayEnd = addDays(dayStart, 1);

    // Fetch existing bookings from database
    const { data } = await supabase
      .from("bookings")
      .select("scheduled_time, duration_minutes")
      .eq("user_id", pageData.user_id)
      .gte("scheduled_time", dayStart.toISOString())
      .lt("scheduled_time", dayEnd.toISOString())
      .neq("status", "cancelled");

    const busy = (data || []).map((b: any) => {
      const start = new Date(b.scheduled_time);
      return { start, end: new Date(start.getTime() + b.duration_minutes * 60000) };
    });
    setExistingBookings(busy);

    // Also check Google Calendar conflicts
    try {
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const resp = await fetch(
        `https://${projectId}.supabase.co/functions/v1/google-calendar-sync`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: anonKey,
          },
          body: JSON.stringify({
            action: "check-conflicts",
            user_id: pageData.user_id,
            time_min: dayStart.toISOString(),
            time_max: dayEnd.toISOString(),
          }),
        },
      );
      const calData = await resp.json();
      if (calData.busy_slots) {
        setCalendarBusy(
          calData.busy_slots.map((s: any) => ({
            start: new Date(s.start),
            end: new Date(s.end),
          })),
        );
      }
    } catch {
      // Calendar check failed silently — still allow booking based on availability rules
      setCalendarBusy([]);
    }
  };

  const allBusySlots = useMemo(() => {
    return [...existingBookings, ...calendarBusy];
  }, [existingBookings, calendarBusy]);

  const timeSlots = useMemo(() => {
    if (!selectedDate || !pageData) return [];
    const dayOfWeek = selectedDate.getDay();
    const daySlots = availability.filter(s => s.day_of_week === dayOfWeek);

    if (daySlots.length === 0) return [];

    const slots: Date[] = [];
    daySlots.forEach(slot => {
      const [startH, startM] = slot.start_time.split(":").map(Number);
      const [endH, endM] = slot.end_time.split(":").map(Number);
      let current = setMinutes(setHours(selectedDate, startH), startM);
      const end = setMinutes(setHours(selectedDate, endH), endM);

      while (isBefore(current, end)) {
        if (isAfter(current, new Date())) {
          const slotEnd = new Date(current.getTime() + pageData.duration_minutes * 60000);
          const isConflict = allBusySlots.some(busy =>
            (isAfter(current, busy.start) && isBefore(current, busy.end)) ||
            (isAfter(slotEnd, busy.start) && isBefore(slotEnd, busy.end)) ||
            (isBefore(current, busy.start) && isAfter(slotEnd, busy.end)) ||
            current.getTime() === busy.start.getTime()
          );
          if (!isConflict) slots.push(new Date(current));
        }
        current = new Date(current.getTime() + pageData.duration_minutes * 60000);
      }
    });
    return slots;
  }, [selectedDate, pageData, availability, allBusySlots]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTime || !pageData) return;
    setSubmitting(true);

    try {
      const { error } = await supabase
        .from("bookings")
        .insert({
          booking_page_id: pageData.id,
          user_id: pageData.user_id,
          client_name: formData.name,
          client_email: formData.email,
          client_phone: formData.phone || null,
          client_company: formData.company || null,
          scheduled_time: selectedTime.toISOString(),
          duration_minutes: pageData.duration_minutes,
          notes: formData.notes || null,
          status: "scheduled",
        });

      if (error) throw error;

      // Create Google Calendar event (fire-and-forget, don't block confirmation)
      const endTime = new Date(selectedTime.getTime() + pageData.duration_minutes * 60000);
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      // Parse additional attendees
      const extraAttendees = formData.additionalAttendees
        .split(/[,;\n]/)
        .map(e => e.trim())
        .filter(e => e.includes("@"));
      const allAttendees = [formData.email, ...extraAttendees];

      fetch(`https://${projectId}.supabase.co/functions/v1/google-calendar-sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: anonKey },
        body: JSON.stringify({
          action: "create-event",
          user_id: pageData.user_id,
          summary: `Meeting with ${formData.name}${formData.company ? ` (${formData.company})` : ""}`,
          description: `Booked via Glass AI\nEmail: ${formData.email}${extraAttendees.length ? `\nAdditional attendees: ${extraAttendees.join(", ")}` : ""}${formData.notes ? `\nNotes: ${formData.notes}` : ""}`,
          start_time: selectedTime.toISOString(),
          end_time: endTime.toISOString(),
          attendees: allAttendees,
        }),
      }).catch(() => { /* silent — calendar event is best-effort */ });

      setStep("confirmed");
    } catch {
      toast.error("Failed to book. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!pageData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <h1 className="text-2xl font-bold mb-2">Page Not Found</h1>
            <p className="text-muted-foreground">This booking page does not exist or is no longer active.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const generateIcsFile = () => {
    if (!selectedTime || !pageData) return;
    const endTime = new Date(selectedTime.getTime() + pageData.duration_minutes * 60000);
    const pad = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const uid = `${Date.now()}@glassai.dev`;
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Glass AI//Scheduling//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:REQUEST",
      "BEGIN:VEVENT",
      `DTSTART:${pad(selectedTime)}`,
      `DTEND:${pad(endTime)}`,
      `SUMMARY:${pageData.title}`,
      `DESCRIPTION:Meeting booked via Glass AI`,
      `UID:${uid}`,
      `ORGANIZER:MAILTO:noreply@glassai.dev`,
      `ATTENDEE;RSVP=TRUE:MAILTO:${formData.email}`,
      "STATUS:CONFIRMED",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "meeting.ics";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (step === "confirmed") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center space-y-4">
            <div className="h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto">
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
            <h1 className="text-2xl font-bold">Meeting Scheduled!</h1>
            <p className="text-muted-foreground">
              Your meeting has been booked for{" "}
              {selectedTime && format(selectedTime, "EEEE, MMMM d, yyyy 'at' h:mm a")}.
            </p>
            <Button variant="outline" className="gap-2" onClick={generateIcsFile}>
              <Download className="h-4 w-4" />
              Add to Calendar (.ics)
            </Button>
            <p className="text-xs text-muted-foreground">
              Works with Outlook, Apple Calendar, Google Calendar, and more.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">{pageData.title}</h1>
          {pageData.description && (
            <p className="text-muted-foreground mt-2">{pageData.description}</p>
          )}
          <Badge variant="secondary" className="mt-3">
            <Clock className="h-3 w-3 mr-1" />
            {pageData.duration_minutes} min
          </Badge>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Left: Calendar / Time */}
          <Card>
            <CardContent className="p-6">
              {step === "date" && (
                <div className="space-y-4">
                  <Label className="text-lg font-semibold">Select a Date</Label>
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      setSelectedDate(date);
                      if (date) setStep("time");
                    }}
                    disabled={(date) =>
                      date < startOfDay(new Date()) ||
                      date > addDays(new Date(), 60) ||
                      !availability.some(s => s.day_of_week === date.getDay())
                    }
                    className="rounded-md border mx-auto"
                  />
                </div>
              )}

              {step === "time" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-lg font-semibold">
                      {selectedDate && format(selectedDate, "EEEE, MMM d")}
                    </Label>
                    <Button variant="ghost" size="sm" onClick={() => { setStep("date"); setSelectedTime(null); }}>
                      <ChevronLeft className="h-4 w-4 mr-1" /> Back
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 max-h-[400px] overflow-y-auto">
                    {timeSlots.map((time) => (
                      <Button
                        key={time.toISOString()}
                        variant={selectedTime?.getTime() === time.getTime() ? "default" : "outline"}
                        onClick={() => setSelectedTime(time)}
                        className="text-sm"
                      >
                        {format(time, "h:mm a")}
                      </Button>
                    ))}
                    {timeSlots.length === 0 && (
                      <p className="col-span-2 text-sm text-muted-foreground text-center py-8">
                        No available times on this date
                      </p>
                    )}
                  </div>
                  {selectedTime && (
                    <Button className="w-full mt-4" onClick={() => setStep("details")}>
                      Continue
                    </Button>
                  )}
                </div>
              )}

              {step === "details" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-lg font-semibold">Your Details</Label>
                    <Button variant="ghost" size="sm" onClick={() => setStep("time")}>
                      <ChevronLeft className="h-4 w-4 mr-1" /> Back
                    </Button>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3 text-sm">
                    <p className="font-medium">{selectedDate && format(selectedDate, "EEEE, MMMM d, yyyy")}</p>
                    <p className="text-muted-foreground">{selectedTime && format(selectedTime, "h:mm a")} · {pageData.duration_minutes} min</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Right: Form (shown on details step) */}
          {step === "details" && (
            <Card>
              <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="name"><User className="h-3 w-3 inline mr-1" />Name *</Label>
                    <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                  </div>
                  <div>
                    <Label htmlFor="email"><Mail className="h-3 w-3 inline mr-1" />Email *</Label>
                    <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
                  </div>
                  <div>
                    <Label htmlFor="phone"><Phone className="h-3 w-3 inline mr-1" />Phone</Label>
                    <Input id="phone" type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                  </div>
                  <div>
                    <Label htmlFor="company"><Building2 className="h-3 w-3 inline mr-1" />Company</Label>
                    <Input id="company" value={formData.company} onChange={(e) => setFormData({ ...formData, company: e.target.value })} />
                  </div>
                  <div>
                    <Label htmlFor="additionalAttendees"><Users className="h-3 w-3 inline mr-1" />Additional Attendees</Label>
                    <Textarea
                      id="additionalAttendees"
                      value={formData.additionalAttendees}
                      onChange={(e) => setFormData({ ...formData, additionalAttendees: e.target.value })}
                      rows={2}
                      placeholder="colleague@company.com, teammate@company.com"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Separate emails with commas. They'll receive a calendar invite.</p>
                  </div>
                  <div>
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea id="notes" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} rows={2} />
                  </div>
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Booking...</> : "Confirm Booking"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Summary card when not on details step */}
          {step !== "details" && (
            <Card>
              <CardContent className="p-6 space-y-4">
                <h3 className="text-lg font-semibold">Meeting Details</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{pageData.duration_minutes} minute meeting</span>
                  </div>
                  {selectedDate && (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-primary" />
                      <span>{format(selectedDate, "EEEE, MMMM d, yyyy")}</span>
                    </div>
                  )}
                  {selectedTime && (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-primary" />
                      <span>{format(selectedTime, "h:mm a")}</span>
                    </div>
                  )}
                </div>
                <div className="pt-4 border-t text-xs text-muted-foreground">
                  Powered by Glass AI · Free scheduling
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
