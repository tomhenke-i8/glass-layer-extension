import { useState } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchSessions, fetchReports, generateDailyReport } from "@/lib/api";
import { Activity, FileText, Zap, TrendingUp, Sparkles, Search, ArrowRight, Compass, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useUserTier } from "@/hooks/useUserTier";
import { useTierCelebration } from "@/hooks/useTierCelebration";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import StatsCard from "@/components/StatsCard";
import RecentSessions from "@/components/RecentSessions";
import QuickActions from "@/components/QuickActions";
import InlineChatSheet from "@/components/InlineChatSheet";
import DesktopStatusPanel from "@/components/DesktopStatusPanel";
import DesktopCoachingPanel from "@/components/DesktopCoachingPanel";
import DashboardCharts from "@/components/DashboardCharts";

import ActivityPulse from "@/components/ActivityPulse";
import SetupChecklist from "@/components/onboarding/SetupChecklist";
import ProgressiveOnboarding from "@/components/onboarding/ProgressiveOnboarding";
import { useOnboardingProgress } from "@/hooks/useOnboardingProgress";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { usePersona } from "@/hooks/usePersona";
import PersonaSelector from "@/components/onboarding/PersonaSelector";
import PersonalHome from "@/components/home/PersonalHome";
import ProfessionalHome from "@/components/home/ProfessionalHome";
import OpenClawHome from "@/components/home/OpenClawHome";
import type { Persona } from "@/hooks/usePersona";

function WelcomeCard({ onDismiss }: { onDismiss: () => void }) {
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border bg-card p-8 text-center space-y-6"
    >
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10">
        <Compass className="w-8 h-8 text-primary" />
      </div>
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Welcome to Glass AI</h2>
        <p className="text-muted-foreground max-w-md mx-auto">
          Your AI agent is ready. Tell it what you need done — email, calendar, LinkedIn, bill pay, and more. You approve every action.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <Button onClick={() => navigate("/agent")} size="lg" className="gap-2">
          Run Your First Agent
          <ArrowRight className="w-4 h-4" />
        </Button>
        <Button onClick={() => navigate("/download")} variant="outline" size="lg">
          Get the Extension
        </Button>
      </div>
      <div className="pt-4 border-t border-border flex flex-col items-center gap-2">
        <p className="text-xs text-muted-foreground">
          Run a few agent tasks to unlock more features like session history, reports, and achievements.
        </p>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => navigate("/demo")}
            variant="ghost"
            size="sm"
            className="gap-2 text-muted-foreground hover:text-primary"
          >
            <Play className="w-3.5 h-3.5" />
            Take the Product Tour
          </Button>
          <Button
            onClick={onDismiss}
            variant="ghost"
            size="sm"
            className="text-muted-foreground/60 hover:text-muted-foreground text-xs"
          >
            Dismiss
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { tier, sessionCount } = useUserTier();
  useTierCelebration();
  usePageTitle("Dashboard");
  const { preferences, needsOnboarding } = useUserPreferences();
  const { persona, config, setPersona, isLoading: personaLoading } = usePersona();
  const { progress } = useOnboardingProgress();
  const [searchQuery, setSearchQuery] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInitialQuery, setChatInitialQuery] = useState("");

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();
      return data;
    },
    enabled: !!user,
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ["sessions"],
    queryFn: () => fetchSessions(20),
  });

  const { data: reports = [] } = useQuery({
    queryKey: ["reports"],
    queryFn: () => fetchReports(5),
  });

  const queryClient = useQueryClient();
  const reportMutation = useMutation({
    mutationFn: () => generateDailyReport(),
    onSuccess: () => {
      toast.success("Daily report generated!");
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const completedSessions = sessions.filter((s) => s.result === "completed").length;
  const completionRate = sessions.length > 0 ? Math.round((completedSessions / sessions.length) * 100) : 0;

  const [welcomeDismissed, setWelcomeDismissed] = useState(() => {
    return localStorage.getItem("glass-welcome-dismissed") === "true";
  });

  const dismissWelcome = () => {
    localStorage.setItem("glass-welcome-dismissed", "true");
    setWelcomeDismissed(true);
  };

  // Show progressive onboarding for brand-new users who haven't completed it
  const showProgressiveOnboarding = needsOnboarding && !progress.welcome_done && !welcomeDismissed;

  // Show persona selector if user has completed onboarding but hasn't picked a persona
  const [personaSaving, setPersonaSaving] = useState(false);
  const showPersonaSelector = !personaLoading && preferences && preferences.onboarding_completed && !preferences.persona;

  const handlePersonaSelect = async (p: Persona) => {
    setPersonaSaving(true);
    try {
      await setPersona(p);
    } finally {
      setPersonaSaving(false);
    }
  };

  // Progressive onboarding for brand-new users
  if (showProgressiveOnboarding) {
    return (
      <>
        {showPersonaSelector && (
          <PersonaSelector onSelect={handlePersonaSelect} isSaving={personaSaving} />
        )}
        <ProgressiveOnboarding
          onComplete={() => dismissWelcome()}
          onSkip={() => dismissWelcome()}
        />
      </>
    );
  }

  // Persona selector overlay (shown before any home screen)
  if (showPersonaSelector) {
    return <PersonaSelector onSelect={handlePersonaSelect} isSaving={personaSaving} />;
  }

  // New users who haven't dismissed welcome
  if (tier === "new" && !welcomeDismissed) {
    return (
      <div className="space-y-8 animate-slide-up max-w-2xl mx-auto">
        <WelcomeCard onDismiss={dismissWelcome} />
        <SetupChecklist />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchQuery.trim()) {
              setChatInitialQuery(searchQuery.trim());
              setChatOpen(true);
              setSearchQuery("");
            }
          }}
          className="relative"
        >
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="What do you need help with?"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-14 rounded-xl border-border bg-card pl-12 text-base placeholder:text-muted-foreground/60 focus-visible:ring-primary"
          />
        </form>
        <InlineChatSheet isOpen={chatOpen} onClose={() => setChatOpen(false)} initialQuery={chatInitialQuery} />
      </div>
    );
  }

  // Persona-specific home screens
  if (welcomeDismissed) {
    if (persona === "openclaw") return <OpenClawHome displayName={profile?.display_name || undefined} />;
    if (persona === "professional") return <ProfessionalHome displayName={profile?.display_name || undefined} />;
    return <PersonalHome displayName={profile?.display_name || undefined} />;
  }

  // Fallback: default personal home
  return <PersonalHome displayName={profile?.display_name || undefined} />;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}
