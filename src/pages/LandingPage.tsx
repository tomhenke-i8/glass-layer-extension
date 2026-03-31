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
import TrustSecurity from "@/components/landing/TrustSecurity";
import SavingsCalculator from "@/components/landing/SavingsCalculator";
import TeamSection from "@/components/landing/TeamSection";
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
      <ErrorBoundary><TrustSecurity /></ErrorBoundary>
      <ErrorBoundary><SavingsCalculator /></ErrorBoundary>
      <div id="about">
        <ErrorBoundary><SecondBrain /></ErrorBoundary>
      </div>
      <ErrorBoundary><SocialProof /></ErrorBoundary>
      <div id="team">
        <ErrorBoundary><TeamSection /></ErrorBoundary>
      </div>
      <div id="pricing">
        <ErrorBoundary><CTA /></ErrorBoundary>
      </div>
      <footer className="border-t border-border py-10">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-3">Product</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <a href="/demo" className="block hover:text-foreground transition-colors">Demo</a>
                <a href="/marketplace" className="block hover:text-foreground transition-colors">Marketplace</a>
                <a href="/billing" className="block hover:text-foreground transition-colors">Pricing</a>
                <a href="/specs" className="block hover:text-foreground transition-colors">Specs</a>
                <a href="/download" className="block hover:text-foreground transition-colors">Download</a>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-3">Resources</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <a href="/roadmap" className="block hover:text-foreground transition-colors">Roadmap</a>
                <a href="/support" className="block hover:text-foreground transition-colors">Support</a>
                <a href="/templates" className="block hover:text-foreground transition-colors">Task Library</a>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-3">Legal</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <a href="/privacy" className="block hover:text-foreground transition-colors">Privacy Policy</a>
                <a href="/terms" className="block hover:text-foreground transition-colors">Terms of Service</a>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-3">Company</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <a href="mailto:support@glassai.dev" className="block hover:text-foreground transition-colors">Contact</a>
                <a href="/auth" className="block hover:text-foreground transition-colors">Sign In</a>
              </div>
            </div>
          </div>
          <div className="border-t border-border/50 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
            <span>© 2026 Glass AI™. A product of Innov8Health LLC. All rights reserved. · Multiple Patents Pending</span>
            <div className="flex items-center gap-4">
              <a href="/privacy" className="hover:text-foreground transition-colors">Privacy</a>
              <a href="/terms" className="hover:text-foreground transition-colors">Terms</a>
              <a href="/support" className="hover:text-foreground transition-colors">Support</a>
            </div>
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
