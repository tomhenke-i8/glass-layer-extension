import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Rocket, CheckCircle2, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";

export default function WaitlistPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from("waitlist_signups" as any)
        .insert({ email: email.trim(), product: "business-in-a-box", source: document.referrer || "direct" } as any);

      if (error) {
        if (error.code === "23505") {
          toast.info("You're already on the list! We'll be in touch.");
          setSubmitted(true);
        } else {
          throw error;
        }
      } else {
        setSubmitted(true);
        toast.success("You're in! We'll notify you first.");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Nav */}
      <nav className="border-b border-border/40 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link to="/" className="text-lg font-bold text-foreground flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Glass AI
          </Link>
          <Link to="/try/agency" className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Agency
          </Link>
        </div>
      </nav>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-lg w-full text-center"
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mx-auto mb-8">
            <Rocket className="w-8 h-8 text-primary" />
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-4 leading-tight">
            Business in a Box
          </h1>

          <p className="text-lg text-muted-foreground mb-3">
            Your idea → revenue. One click.
          </p>

          <p className="text-sm text-muted-foreground mb-10 max-w-md mx-auto">
            End-to-end information product sales — storefront, payments, delivery, marketing — all built and deployed automatically. No infrastructure costs. No tech skills needed.
          </p>

          {!submitted ? (
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
              <Input
                type="email"
                placeholder="you@agency.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="flex-1 h-12 text-base bg-card border-border/60"
              />
              <Button
                type="submit"
                disabled={loading}
                size="lg"
                className="h-12 px-6 gap-2 shadow-lg shadow-primary/20 shrink-0"
              >
                {loading ? "Joining..." : "Notify Me First"}
                <Sparkles className="w-4 h-4" />
              </Button>
            </form>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-card/60 border border-border/40 rounded-2xl p-8 max-w-md mx-auto"
            >
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-foreground mb-2">You're on the list!</h2>
              <p className="text-sm text-muted-foreground">
                We'll email you before anyone else when Business in a Box launches. Early feedback = features built for you.
              </p>
            </motion.div>
          )}

          <p className="text-xs text-muted-foreground/60 mt-8">
            No spam. Just a launch notification. Unsubscribe anytime.
          </p>

          {/* Teaser bullets */}
          <div className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left max-w-lg mx-auto">
            {[
              { emoji: "🎯", title: "Describe your idea", desc: "Tell us what you want to sell — course, template, guide, toolkit" },
              { emoji: "⚡", title: "We build it", desc: "Storefront, checkout, delivery, and marketing — all automated" },
              { emoji: "💰", title: "Start earning", desc: "Live in minutes. No hosting costs. No code. Just revenue" },
            ].map((item) => (
              <div key={item.title} className="bg-card/40 border border-border/30 rounded-xl p-4">
                <div className="text-2xl mb-2">{item.emoji}</div>
                <h3 className="text-sm font-medium text-foreground mb-1">{item.title}</h3>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
