import { useState } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { MessageCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import ThreeViews from "@/components/landing/ThreeViews";
import Features from "@/components/landing/Features";
import Comparison from "@/components/landing/Comparison";
import HowItWorks from "@/components/landing/HowItWorks";
import UseCases from "@/components/landing/UseCases";
import SecondBrain from "@/components/landing/SecondBrain";
import SocialProof from "@/components/landing/SocialProof";
import CTA from "@/components/landing/CTA";
import FloatingChatPanel from "@/components/FloatingChatPanel";
import ErrorBoundary from "@/components/ErrorBoundary";

const LandingPage = () => {
  const [chatOpen, setChatOpen] = useState(false);
  usePageTitle("Your Window into OpenClaw Power");

  return (
    <div className="min-h-screen bg-background">
      <ErrorBoundary><Navbar /></ErrorBoundary>
      <ErrorBoundary><Hero /></ErrorBoundary>
      <ErrorBoundary><ThreeViews /></ErrorBoundary>
      <ErrorBoundary><HowItWorks /></ErrorBoundary>
      <ErrorBoundary><Comparison /></ErrorBoundary>
      <div id="features">
        <ErrorBoundary><Features /></ErrorBoundary>
      </div>
      <div id="usecases">
        <ErrorBoundary><UseCases /></ErrorBoundary>
      </div>
      <ErrorBoundary><SecondBrain /></ErrorBoundary>
      <ErrorBoundary><SocialProof /></ErrorBoundary>
      <ErrorBoundary><CTA /></ErrorBoundary>
      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <span>© 2026 Glass AI — Your window into OpenClaw power.</span>
          <div className="flex items-center gap-4">
            <a href="/roadmap" className="hover:text-foreground transition-colors">Roadmap & Feature Requests</a>
            <a href="/privacy" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="/support" className="hover:text-foreground transition-colors">Support</a>
          </div>
        </div>
      </footer>

      {/* Floating chat panel */}
      <FloatingChatPanel isOpen={chatOpen} onClose={() => setChatOpen(false)} />

      {/* FAB to open chat — using div wrapper to avoid framer-motion ref warning */}
      <AnimatePresence>
        {!chatOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed bottom-6 right-6 z-[9999]"
          >
            <button
              onClick={() => setChatOpen(true)}
              className="w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-110 transition-transform flex items-center justify-center"
              style={{ boxShadow: "0 4px 24px hsl(var(--primary) / 0.4)" }}
              title="Open Glass AI Chat"
              aria-label="Open Glass AI Chat"
            >
              <MessageCircle className="w-6 h-6" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LandingPage;
