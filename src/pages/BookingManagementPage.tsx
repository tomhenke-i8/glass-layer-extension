import { useState, useEffect } from "react";
import { getPublicOrigin } from "@/lib/public-url";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Calendar, Clock, ExternalLink, Copy, Code, Video, FileText, Send, CheckCircle, XCircle, Loader2, Unlink } from "lucide-react";
import { useGoogleCalendar } from "@/hooks/useGoogleCalendar";
import { format } from "date-fns";

interface BookingPage {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  duration_minutes: number;
  buffer_minutes: number;
  is_active: boolean;
  auto_create_deal: boolean;
  email_reminders_enabled: boolean;
  created_at: string;
}

interface Booking {
  id: string;
  client_name: string;
  client_email: string;
  client_company: string | null;
  scheduled_time: string;
  duration_minutes: number;
  status: string;
  meeting_url: string | null;
  notes: string | null;
}

interface MeetingRecording {
  id: string;
  booking_id: string;
  ai_summary: string | null;
  action_items: any[];
  follow_up_drafted: boolean;
  follow_up_sent: boolean;
  created_at: string;
}

interface TimeSlot {
  day: number;
  start: string;
  end: string;
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function BookingManagementPage() {
  usePageTitle("Scheduling");
  const { user } = useAuth();
  const { status: calStatus, startConnect: connectCalendar, disconnect: disconnectCalendar } = useGoogleCalendar();
  const [pages, setPages] = useState<BookingPage[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [recordings, setRecordings] = useState<MeetingRecording[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [formData, setFormData] = useState({
    title: "Book a Call",
    slug: "",
    description: "",
    duration_minutes: 30,
    buffer_minutes: 15,
    auto_create_deal: true,
    email_reminders_enabled: true,
  });

  const [availability, setAvailability] = useState<TimeSlot[]>([
    { day: 1, start: "09:00", end: "17:00" },
    { day: 2, start: "09:00", end: "17:00" },
    { day: 3, start: "09:00", end: "17:00" },
    { day: 4, start: "09:00", end: "17:00" },
    { day: 5, start: "09:00", end: "17:00" },
  ]);

  useEffect(() => {
    if (user) fetchAll();
  }, [user]);

  const fetchAll = async () => {
    const [pagesRes, bookingsRes, recordingsRes] = await Promise.all([
      supabase.from("booking_pages").select("*").order("created_at", { ascending: false }),
      supabase.from("bookings").select("*").order("scheduled_time", { ascending: false }).limit(50),
      supabase.from("meeting_recordings").select("*").order("created_at", { ascending: false }).limit(20),
    ]);
    setPages((pagesRes.data || []) as BookingPage[]);
    setBookings((bookingsRes.data || []) as Booking[]);
    setRecordings((recordingsRes.data || []) as MeetingRecording[]);
    setLoading(false);
  };

  const generateSlug = (title: string) =>
    title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const handleCreate = async () => {
    if (!user) return;
    const slug = formData.slug || generateSlug(formData.title);

    try {
      const { data: page, error } = await supabase
        .from("booking_pages")
        .insert({
          ...formData,
          slug,
          user_id: user.id,
          embed_code: `<iframe src="${getPublicOrigin()}/book/${slug}" width="100%" height="800" frameborder="0"></iframe>`,
        })
        .select()
        .single();

      if (error) throw error;

      const availData = availability.map(slot => ({
        booking_page_id: page.id,
        day_of_week: slot.day,
        start_time: slot.start,
        end_time: slot.end,
      }));

      await supabase.from("booking_availability").insert(availData);

      toast.success("Booking page created!");
      setIsCreateOpen(false);
      fetchAll();
    } catch (e: any) {
      toast.error(e.message || "Failed to create");
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "scheduled": return "default";
      case "completed": return "secondary";
      case "cancelled": return "destructive";
      default: return "outline";
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Scheduling</h1>
          <p className="text-sm text-muted-foreground">Manage booking pages, meetings, and AI summaries — your free Calendly replacement</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> New Booking Page</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Booking Page</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Title</Label>
                <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
              </div>
              <div>
                <Label>URL Slug</Label>
                <Input value={formData.slug} onChange={(e) => setFormData({ ...formData, slug: e.target.value })} placeholder={generateSlug(formData.title)} />
                <p className="text-xs text-muted-foreground mt-1">
                  Link: {getPublicOrigin()}/book/{formData.slug || generateSlug(formData.title)}
                </p>
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={2} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Duration</Label>
                  <Select value={formData.duration_minutes.toString()} onValueChange={(v) => setFormData({ ...formData, duration_minutes: parseInt(v) })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 min</SelectItem>
                      <SelectItem value="30">30 min</SelectItem>
                      <SelectItem value="45">45 min</SelectItem>
                      <SelectItem value="60">60 min</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Buffer</Label>
                  <Select value={formData.buffer_minutes.toString()} onValueChange={(v) => setFormData({ ...formData, buffer_minutes: parseInt(v) })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">None</SelectItem>
                      <SelectItem value="10">10 min</SelectItem>
                      <SelectItem value="15">15 min</SelectItem>
                      <SelectItem value="30">30 min</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="mb-3 block">Availability</Label>
                <div className="space-y-2">
                  {DAYS.map((day, idx) => {
                    const slot = availability.find(s => s.day === idx);
                    return (
                      <div key={idx} className="flex items-center gap-3">
                        <div className="w-24 text-sm">{day}</div>
                        <Input
                          type="time"
                          value={slot?.start || ""}
                          onChange={(e) => {
                            const newAvail = availability.filter(s => s.day !== idx);
                            if (e.target.value) newAvail.push({ day: idx, start: e.target.value, end: slot?.end || "17:00" });
                            setAvailability(newAvail.sort((a, b) => a.day - b.day));
                          }}
                          className="w-28"
                        />
                        <span className="text-sm">to</span>
                        <Input
                          type="time"
                          value={slot?.end || ""}
                          onChange={(e) => {
                            const newAvail = availability.filter(s => s.day !== idx);
                            if (e.target.value && slot) newAvail.push({ day: idx, start: slot.start, end: e.target.value });
                            setAvailability(newAvail.sort((a, b) => a.day - b.day));
                          }}
                          className="w-28"
                          disabled={!slot}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-3 pt-4 border-t">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">Auto-create deal</p>
                    <p className="text-xs text-muted-foreground">Create pipeline deal on booking</p>
                  </div>
                  <Switch checked={formData.auto_create_deal} onCheckedChange={(c) => setFormData({ ...formData, auto_create_deal: c })} />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">Email reminders</p>
                    <p className="text-xs text-muted-foreground">24h reminder before meeting</p>
                  </div>
                  <Switch checked={formData.email_reminders_enabled} onCheckedChange={(c) => setFormData({ ...formData, email_reminders_enabled: c })} />
                </div>
              </div>
              <Button onClick={handleCreate} className="w-full">Create Booking Page</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Google Calendar Connection Card */}
      <Card className={calStatus.connected ? "border-green-500/30 bg-green-500/5" : "border-dashed border-primary/30"}>
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${calStatus.connected ? "bg-green-500/10" : "bg-primary/10"}`}>
              <Calendar className={`h-5 w-5 ${calStatus.connected ? "text-green-500" : "text-primary"}`} />
            </div>
            <div>
              <p className="font-medium text-sm">
                {calStatus.connected ? "Google Calendar Connected" : "Connect Google Calendar"}
              </p>
              <p className="text-xs text-muted-foreground">
                {calStatus.connected
                  ? `Synced with ${calStatus.email} — new bookings auto-create calendar events`
                  : "Prevent double-bookings by syncing your calendar"}
              </p>
            </div>
          </div>
          {calStatus.loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : calStatus.connected ? (
            <Button size="sm" variant="ghost" onClick={disconnectCalendar}>
              <Unlink className="h-3 w-3 mr-1" /> Disconnect
            </Button>
          ) : (
            <Button size="sm" onClick={connectCalendar}>
              <Calendar className="h-3 w-3 mr-1" /> Connect
            </Button>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="pages">
        <TabsList>
          <TabsTrigger value="pages"><Calendar className="h-4 w-4 mr-1" /> Pages</TabsTrigger>
          <TabsTrigger value="upcoming"><Clock className="h-4 w-4 mr-1" /> Upcoming</TabsTrigger>
          <TabsTrigger value="recordings"><Video className="h-4 w-4 mr-1" /> Recordings</TabsTrigger>
        </TabsList>

        <TabsContent value="pages" className="mt-6">
          <div className="grid md:grid-cols-2 gap-4">
            {pages.map((page) => (
              <Card key={page.id}>
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold">{page.title}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-1">{page.description}</p>
                    </div>
                    <Badge variant={page.is_active ? "default" : "secondary"}>
                      {page.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div className="flex gap-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{page.duration_minutes}m</span>
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{page.buffer_minutes}m buffer</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => window.open(`/book/${page.slug}`, "_blank")}>
                      <ExternalLink className="h-3 w-3 mr-1" /> Open
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => copyToClipboard(`${getPublicOrigin()}/book/${page.slug}`, "Link")}>
                      <Copy className="h-3 w-3 mr-1" /> Link
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => copyToClipboard(page.slug, "Embed code")}>
                      <Code className="h-3 w-3 mr-1" /> Embed
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {pages.length === 0 && (
              <div className="col-span-2 text-center py-12 text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No booking pages yet</p>
                <p className="text-sm">Create your first page to start accepting meetings</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="upcoming" className="mt-6">
          <div className="space-y-3">
            {bookings.filter(b => b.status !== "cancelled").map((booking) => (
              <Card key={booking.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{booking.client_name}</span>
                      <Badge variant={statusColor(booking.status) as any}>{booking.status}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(booking.scheduled_time), "MMM d, yyyy 'at' h:mm a")} · {booking.duration_minutes}m
                    </p>
                    {booking.client_company && (
                      <p className="text-xs text-muted-foreground">{booking.client_company}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {booking.meeting_url && (
                      <Button size="sm" variant="outline" onClick={() => window.open(booking.meeting_url!, "_blank")}>
                        <Video className="h-3 w-3 mr-1" /> Join
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
            {bookings.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No bookings yet</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="recordings" className="mt-6">
          <div className="space-y-3">
            {recordings.map((rec) => (
              <Card key={rec.id}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      <span className="font-medium text-sm">Meeting Summary</span>
                      <span className="text-xs text-muted-foreground">{format(new Date(rec.created_at), "MMM d, yyyy")}</span>
                    </div>
                    <div className="flex gap-2">
                      {rec.follow_up_drafted && !rec.follow_up_sent && (
                        <Badge variant="outline"><Send className="h-3 w-3 mr-1" /> Draft ready</Badge>
                      )}
                      {rec.follow_up_sent && (
                        <Badge variant="secondary"><CheckCircle className="h-3 w-3 mr-1" /> Sent</Badge>
                      )}
                    </div>
                  </div>
                  {rec.ai_summary && (
                    <p className="text-sm text-muted-foreground">{rec.ai_summary}</p>
                  )}
                  {rec.action_items.length > 0 && (
                    <div className="text-xs space-y-1">
                      <p className="font-medium">Action Items:</p>
                      {(rec.action_items as string[]).map((item, i) => (
                        <p key={i} className="text-muted-foreground">• {item}</p>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
            {recordings.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <Video className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No meeting recordings yet</p>
                <p className="text-sm">Recordings and AI summaries will appear here after meetings</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
