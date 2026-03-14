import { useState, useEffect } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { motion } from "framer-motion";
import { Sparkles, ChevronUp, Send, Rocket, Users, Globe, Eye, Zap, Mail, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface FeatureRequest {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  votes: number;
  created_at: string;
  user_voted?: boolean;
}

const COMING_SOON = [
  { icon: Rocket, label: "Paid Marketplace", desc: "Sell and monetize your custom agents" },
  { icon: Users, label: "Team & Enterprise Plans", desc: "Shared agents, org-level controls, SSO" },
  { icon: Globe, label: "WhatsApp & Telegram Agents", desc: "Run agents from your messaging apps" },
  { icon: Eye, label: "Visual Guidance Layer", desc: "On-screen step-by-step overlays for complex tasks" },
  { icon: Zap, label: "Unlimited Agents", desc: "Remove caps on concurrent agent runs" },
];

const CATEGORIES = ["Agents", "Connectors", "UI", "Safety", "Other"];

export default function RoadmapPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<FeatureRequest[]>([]);
  usePageTitle("Roadmap");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Other");
  const [submitting, setSubmitting] = useState(false);
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistDone, setWaitlistDone] = useState(false);
  const [votingIds, setVotingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadRequests();
  }, [user]);

  async function loadRequests() {
    const { data } = await supabase
      .from("feature_requests")
      .select("*")
      .order("votes", { ascending: false })
      .limit(50);

    if (!data) return;

    let votedSet = new Set<string>();
    if (user) {
      const { data: votes } = await supabase
        .from("feature_request_votes")
        .select("request_id")
        .eq("user_id", user.id);
      if (votes) votedSet = new Set(votes.map((v: any) => v.request_id));
    }

    setRequests(data.map((r: any) => ({ ...r, user_voted: votedSet.has(r.id) })));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { toast.error("Sign in to submit a request"); return; }
    if (!title.trim()) { toast.error("Title is required"); return; }
    setSubmitting(true);
    const { error } = await supabase.from("feature_requests").insert({
      user_id: user.id,
      title: title.trim(),
      description: description.trim(),
      category,
    });
    setSubmitting(false);
    if (error) { toast.error("Failed to submit"); return; }
    toast.success("Feature request submitted!");
    setTitle(""); setDescription(""); setCategory("Other");
    loadRequests();
  }

  async function handleVote(req: FeatureRequest) {
    if (!user) { toast.error("Sign in to vote"); return; }
    if (votingIds.has(req.id)) return;
    setVotingIds(prev => new Set(prev).add(req.id));

    if (req.user_voted) {
      await supabase.from("feature_request_votes").delete().eq("request_id", req.id).eq("user_id", user.id);
      await supabase.rpc("increment_votes", { p_request_id: req.id, p_delta: -1 });
    } else {
      await supabase.from("feature_request_votes").insert({ request_id: req.id, user_id: user.id });
      await supabase.rpc("increment_votes", { p_request_id: req.id, p_delta: 1 });
    }

    setVotingIds(prev => { const n = new Set(prev); n.delete(req.id); return n; });
    loadRequests();
  }

  async function handleWaitlist(e: React.FormEvent) {
    e.preventDefault();
    if (!waitlistEmail.trim()) return;
    const { data, error } = await supabase.functions.invoke("validate-invite", {
      body: { action: "join_waitlist", email: waitlistEmail.trim() },
    });
    if (data?.already_exists) { toast.info("You're already on the list!"); setWaitlistDone(true); return; }
    if (error) { toast.error("Something went wrong"); return; }
    toast.success("You're on the early access list!");
    setWaitlistDone(true);
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="py-16 md:py-24 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-warm-radial opacity-40" />
        <div className="container mx-auto px-6 relative z-10">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/20 mb-6 bg-primary/5">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span className="text-sm text-primary font-medium">Roadmap</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-bold mb-4">Glass AI Roadmap & Your Voice</h1>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              Current version: <strong>v1 (March 2026)</strong> — easy OpenClaw with chat, task templates, marketplace (free), Safe Web Mode.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Coming Soon */}
      <section className="py-12 border-t border-border/50">
        <div className="container mx-auto px-6">
          <h2 className="text-2xl font-bold mb-8 text-center">Coming Soon</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {COMING_SOON.map((item) => (
              <Card key={item.label} className="bg-card/50 border-border/50">
                <CardContent className="pt-6 flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                    <item.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{item.label}</p>
                    <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Request Form */}
      <section className="py-12 border-t border-border/50">
        <div className="container mx-auto px-6 max-w-2xl">
          <h2 className="text-2xl font-bold mb-6 text-center">Request a Feature</h2>
          <Card className="bg-card/50 border-border/50">
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  placeholder="Feature title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={120}
                  required
                />
                <Textarea
                  placeholder="Describe your idea…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={1000}
                  rows={3}
                />
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="submit" disabled={submitting || !user} className="w-full gap-2">
                  <Send className="h-4 w-4" />
                  {submitting ? "Submitting…" : "Submit Request"}
                </Button>
                {!user && (
                  <p className="text-xs text-muted-foreground text-center">
                    <a href="/auth" className="text-primary hover:underline font-medium">Sign in</a> to submit a feature request.
                  </p>
                )}
              </form>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Public Backlog */}
      <section className="py-12 border-t border-border/50">
        <div className="container mx-auto px-6 max-w-2xl">
          <h2 className="text-2xl font-bold mb-6 text-center">Public Backlog</h2>
          {requests.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm">No requests yet. Be the first!</p>
          ) : (
            <div className="space-y-3">
              {requests.map((req) => (
                <Card key={req.id} className="bg-card/50 border-border/50">
                  <CardContent className="pt-4 pb-4 flex items-start gap-3">
                    <button
                      onClick={() => handleVote(req)}
                      disabled={!user || votingIds.has(req.id)}
                      className={`flex flex-col items-center gap-0.5 min-w-[48px] rounded-lg py-1.5 px-2 transition-colors ${
                        req.user_voted
                          ? "bg-primary/15 text-primary"
                          : "bg-secondary/50 text-muted-foreground hover:bg-secondary"
                      }`}
                      aria-label={`Vote for ${req.title}`}
                    >
                      <ChevronUp className="h-4 w-4" />
                      <span className="text-sm font-bold">{req.votes}</span>
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{req.title}</p>
                      {req.description && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{req.description}</p>
                      )}
                      <Badge variant="outline" className="mt-2 text-xs">{req.category}</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Waitlist */}
      <section className="py-16 border-t border-border/50">
        <div className="container mx-auto px-6 max-w-md text-center">
          <Mail className="h-8 w-8 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Get Early Access</h2>
          <p className="text-muted-foreground text-sm mb-6">Be the first to try new features before anyone else.</p>
          {waitlistDone ? (
            <div className="flex items-center justify-center gap-2 text-primary">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-medium">You're on the list!</span>
            </div>
          ) : (
            <form onSubmit={handleWaitlist} className="flex gap-2">
              <Input
                type="email"
                placeholder="you@example.com"
                value={waitlistEmail}
                onChange={(e) => setWaitlistEmail(e.target.value)}
                required
                className="flex-1"
              />
              <Button type="submit">Join</Button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
