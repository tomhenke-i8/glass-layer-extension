import { useState } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { supabase } from "@/integrations/supabase/client";
import { Heart, Sparkles, CheckCircle2, ShoppingBag, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const ETSY_LINK = "https://www.etsy.com/listing/4468621949/endometrial-cancer-awareness-shirt";

export default function TributeSignupPage() {
  usePageTitle("Team Nancy — Greatest Gift");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [contactMessage, setContactMessage] = useState("");
  const [contactSent, setContactSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("Please enter your name and email.");
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from("tribute_participants" as any).insert({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim() || null,
      tribute_slug: "team-nancy",
    } as any);

    setSubmitting(false);

    if (error) {
      if (error.code === "23505") {
        toast.info("You're already signed up! We'll be in touch soon. 💛");
        setSubmitted(true);
        return;
      }
      console.error("Signup error:", error);
      toast.error("Something went wrong. Please try again.");
      return;
    }

    setSubmitted(true);
  };

  const handleContactSubmit = () => {
    if (!contactMessage.trim()) return;
    // Open mailto with pre-filled message
    const subject = encodeURIComponent("Team Nancy — Question");
    const body = encodeURIComponent(contactMessage.trim());
    window.open(`mailto:tom@glassai.dev?subject=${subject}&body=${body}`, "_blank");
    setContactSent(true);
    toast.success("Opening your email app…");
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-rose-50 via-white to-amber-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-100 mx-auto">
            <CheckCircle2 className="w-10 h-10 text-emerald-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">You're In! 💛</h1>
          <p className="text-lg text-gray-600">
            Thank you for joining us as we show Nancy that she is loved.
          </p>
          <p className="text-gray-500">
            You'll receive an invite soon with instructions on how to share your
            video, photo, or message for Nancy's Greatest Gift tribute.
          </p>

          {/* Shirt CTA on success */}
          <a
            href={ETSY_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-amber-100 text-amber-800 hover:bg-amber-200 px-5 py-3 rounded-xl font-medium transition-colors"
          >
            <ShoppingBag className="w-5 h-5" />
            Order a Team Nancy Shirt
          </a>

          <div className="pt-4">
            <Heart className="w-6 h-6 text-rose-400 mx-auto animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-rose-50 via-white to-amber-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 bg-rose-100 text-rose-700 px-4 py-1.5 rounded-full text-sm font-medium">
            <Sparkles className="w-4 h-4" />
            Greatest Gift for Nancy
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 leading-tight">
            Her Fight Is Our Fight
          </h1>
          <p className="text-lg text-gray-600 max-w-md mx-auto">
            We're coming together to show Nancy she is loved. Join us by sharing
            a video, photo, or written message — we'll compile everything into a
            tribute she can treasure forever.
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white/80 backdrop-blur rounded-2xl shadow-lg border border-rose-100 p-6 sm:p-8 space-y-5"
        >
          <p className="text-sm text-gray-500 text-center italic">
            Sign up below and we'll send you an invite with instructions.
          </p>

          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-gray-700">
              Your Name <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Doe"
              required
              className="bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-gray-700">
              Email <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@example.com"
              required
              className="bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone" className="text-gray-700">
              Phone <span className="text-gray-400 text-xs">(optional)</span>
            </Label>
            <Input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(555) 123-4567"
              className="bg-white"
            />
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="w-full bg-rose-600 hover:bg-rose-700 text-white h-12 text-base rounded-xl"
          >
            {submitting ? "Signing up…" : "Count Me In 💛"}
          </Button>
        </form>

        {/* Shirt order card */}
        <a
          href={ETSY_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-4 bg-amber-50 border border-amber-200 rounded-2xl p-5 hover:bg-amber-100 transition-colors group"
        >
          <div className="flex-shrink-0 w-12 h-12 rounded-full bg-amber-200 flex items-center justify-center group-hover:bg-amber-300 transition-colors">
            <ShoppingBag className="w-6 h-6 text-amber-800" />
          </div>
          <div>
            <p className="font-semibold text-gray-900">Order a Team Nancy Shirt</p>
            <p className="text-sm text-gray-500">
              Espresso color recommended · "Her Fight Is Our Fight" + "Team Nancy"
            </p>
            <p className="text-xs text-amber-700 mt-1">Shirts run small — check sizes! A shirt is not required to participate.</p>
          </div>
        </a>

        {/* Contact / Question section */}
        <div className="bg-white/60 backdrop-blur rounded-2xl border border-gray-200 p-5 space-y-3">
          {!showContact ? (
            <button
              onClick={() => setShowContact(true)}
              className="flex items-center gap-3 w-full text-left hover:bg-gray-50 rounded-xl p-2 -m-2 transition-colors"
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">Have a question?</p>
                <p className="text-sm text-gray-500">Reach out to Tom</p>
              </div>
            </button>
          ) : contactSent ? (
            <p className="text-center text-gray-500 text-sm py-2">
              ✅ Check your email app — thanks for reaching out!
            </p>
          ) : (
            <div className="space-y-3">
              <Label className="text-gray-700">Your question or message</Label>
              <Textarea
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                placeholder="What would you like to know?"
                className="bg-white min-h-[80px]"
              />
              <Button
                onClick={handleContactSubmit}
                variant="outline"
                className="w-full"
                disabled={!contactMessage.trim()}
              >
                <MessageCircle className="w-4 h-4 mr-2" />
                Send to Tom
              </Button>
            </div>
          )}
        </div>

        {/* Footer note */}
        <div className="text-center text-sm text-gray-400 space-y-1">
          <p>A shirt is not required — participation is entirely voluntary.</p>
          <p>Every message, photo, or prayer means the world. 🙏</p>
        </div>
      </div>
    </div>
  );
}
