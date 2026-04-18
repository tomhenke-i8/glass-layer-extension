/**
 * BrokerBookingManager
 * 
 * Lists the broker's booking pages and allows creating new ones.
 * Links to the public booking page for sharing in campaigns.
 */
import { useState, useEffect } from "react";
import { initSafeSupabase } from "@/lib/safe-supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Plus, ExternalLink, Copy, CalendarCheck, Clock, Loader2,
} from "lucide-react";

interface BookingPage {
  id: string;
  slug: string;
  title: string;
  duration_minutes: number;
  is_active: boolean;
  created_at: string;
}

export default function BrokerBookingManager() {
  const { user } = useAuth();
  const [pages, setPages] = useState<BookingPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("15 Min Benefits Check-Up");
  const [newDuration, setNewDuration] = useState(15);

  useEffect(() => {
    if (!user) return;
    fetchPages();
  }, [user]);

  const fetchPages = async () => {
    if (!user) return;
    const supabase = await initSafeSupabase();
    if (!supabase) return;
    const { data } = await supabase
      .from("booking_pages")
      .select("id, slug, title, duration_minutes, is_active, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setPages(data || []);
    setLoading(false);
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 40) + "-" + Math.random().toString(36).slice(2, 6);
  };

  const handleCreate = async () => {
    if (!user) return;
    setCreating(true);
    try {
      const slug = generateSlug(newTitle);
      const supabase = await initSafeSupabase();
      if (!supabase) {
        throw new Error("Booking services are still loading. Please refresh and try again.");
      }
      const { error } = await supabase.from("booking_pages").insert({
        user_id: user.id,
        slug,
        title: newTitle,
        duration_minutes: newDuration,
        is_active: true,
      });
      if (error) throw error;

      // Create default availability (Mon-Fri 9-5)
      const { data: page } = await supabase
        .from("booking_pages")
        .select("id")
        .eq("slug", slug)
        .single();

      if (page) {
        const slots = [1, 2, 3, 4, 5].map(day => ({
          booking_page_id: page.id,
          day_of_week: day,
          start_time: "09:00",
          end_time: "17:00",
        }));
        await supabase.from("booking_availability").insert(slots);
      }      

      toast.success("Booking page created with Mon-Fri 9am-5pm availability!");
      setShowCreate(false);
      setNewTitle("15 Min Benefits Check-Up");
      setNewDuration(15);
      fetchPages();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to create page");
    } finally {
      setCreating(false);
    }
  };

  const copyLink = (slug: string) => {
    const url = `${window.location.origin}/book/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success("Booking link copied!");
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {pages.length === 0 && !showCreate && (
        <Card className="border-dashed">
          <CardContent className="py-8 text-center">
            <CalendarCheck className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground mb-4">
              No booking pages yet. Create one to let prospects schedule meetings from your campaigns.
            </p>
            <Button onClick={() => setShowCreate(true)} className="bg-primary text-primary-foreground">
              <Plus className="w-4 h-4 mr-2" /> Create Booking Page
            </Button>
          </CardContent>
        </Card>
      )}

      {pages.map(page => (
        <Card key={page.id}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">{page.title}</CardTitle>
              <Badge variant={page.is_active ? "default" : "secondary"} className="text-[10px]">
                {page.is_active ? "Active" : "Inactive"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
              <Clock className="w-3 h-3" />
              {page.duration_minutes} minutes
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyLink(page.slug)}
                className="gap-1 text-xs"
              >
                <Copy className="w-3 h-3" /> Copy Link
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => window.open(`/book/${page.slug}`, "_blank")}
                className="gap-1 text-xs"
              >
                <ExternalLink className="w-3 h-3" /> Preview
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      {showCreate ? (
        <Card className="border-primary/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">New Booking Page</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label className="text-xs">Meeting Title</Label>
              <Input
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                className="text-sm"
                placeholder="15 Min Benefits Check-Up"
              />
            </div>
            <div>
              <Label className="text-xs">Duration (minutes)</Label>
              <div className="flex gap-2 mt-1">
                {[15, 30, 45, 60].map(d => (
                  <Button
                    key={d}
                    size="sm"
                    variant={newDuration === d ? "default" : "outline"}
                    onClick={() => setNewDuration(d)}
                    className="text-xs"
                  >
                    {d} min
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <Button size="sm" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button
                size="sm"
                onClick={handleCreate}
                disabled={creating || !newTitle.trim()}
                className="bg-primary text-primary-foreground"
              >
                {creating ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Plus className="w-3 h-3 mr-1" />}
                Create Page
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground">
              Default availability: Mon–Fri, 9 AM – 5 PM. You can customize later.
            </p>
          </CardContent>
        </Card>
      ) : pages.length > 0 && (
        <Button variant="outline" size="sm" onClick={() => setShowCreate(true)} className="w-full gap-1 text-xs">
          <Plus className="w-3 h-3" /> Create Another Booking Page
        </Button>
      )}
    </div>
  );
}
