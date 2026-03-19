import { useState } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { supabase } from "@/integrations/supabase/client";
import { Heart, Sparkles, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function TributeSignupPage() {
  usePageTitle("Team Nancy — Greatest Gift");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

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
      console.error("Signup error:", error);
      toast.error("Something went wrong. Please try again.");
      return;
    }

    setSubmitted(true);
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

        {/* Footer note */}
        <div className="text-center text-sm text-gray-400 space-y-1">
          <p>A shirt is not required — participation is entirely voluntary.</p>
          <p>Every message, photo, or prayer means the world. 🙏</p>
        </div>
      </div>
    </div>
  );
}
