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
  const showPersonaSelector = !personaLoading && preferences && preferences.onboarding_completed && !preferences.persona;

  // Persona-specific home screens (after onboarding + welcome dismissed)
  if (!showProgressiveOnboarding && welcomeDismissed) {
    const homeScreen = persona === "openclaw"
      ? <OpenClawHome displayName={profile?.display_name || undefined} />
      : persona === "professional"
        ? <ProfessionalHome displayName={profile?.display_name || undefined} />
        : <PersonalHome displayName={profile?.display_name || undefined} />;

    return (
      <>
        {showPersonaSelector && (
          <PersonaSelector onSelect={setPersona} isSaving={false} />
        )}
        {homeScreen}
      </>
    );
  }

  // New users see the welcome card (unless dismissed)
  if (tier === "new" && !welcomeDismissed && !showProgressiveOnboarding) {
    return (
      <div className="space-y-8 animate-slide-up max-w-2xl mx-auto">
        {showPersonaSelector && (
          <PersonaSelector onSelect={setPersona} isSaving={false} />
        )}
        <WelcomeCard onDismiss={dismissWelcome} />

        {/* Setup checklist nudges */}
        <SetupChecklist />

        {/* Simple search bar even for new users */}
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

        <InlineChatSheet
          isOpen={chatOpen}
          onClose={() => setChatOpen(false)}
          initialQuery={chatInitialQuery}
        />
      </div>
    );
  }

  return (
    <>
      {showPersonaSelector && (
        <PersonaSelector onSelect={setPersona} isSaving={false} />
      )}
      {showProgressiveOnboarding && (
        <ProgressiveOnboarding
          onComplete={() => dismissWelcome()}
          onSkip={() => dismissWelcome()}
        />
      )}
    <div className="space-y-8 animate-slide-up">
      {/* Setup checklist for returning users with incomplete setup */}
      <SetupChecklist />
      {/* Hero section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">
            Good {getGreeting()}, <span className="text-gradient-primary">{profile?.display_name || "Companion"}</span>
          </h2>
          <p className="mt-1 text-muted-foreground">
            Your AI productivity dashboard — track, analyze, optimize.
          </p>
        </div>
        {tier === "power" && (
          <Button
            onClick={() => reportMutation.mutate()}
            disabled={reportMutation.isPending}
            className="gap-2"
          >
            <Sparkles className="h-4 w-4" />
            {reportMutation.isPending ? "Generating..." : "Generate Daily Report"}
          </Button>
        )}
      </div>

      {/* Search bar */}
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
          placeholder="What do you need help with? e.g. 'Change my GitHub password'"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-14 rounded-xl border-border bg-card pl-12 text-base placeholder:text-muted-foreground/60 focus-visible:ring-primary"
        />
      </form>

      <InlineChatSheet
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        initialQuery={chatInitialQuery}
      />

      {/* Activity Pulse */}
      <ActivityPulse />

      {/* Analytics Charts */}
      <DashboardCharts sessions={sessions} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Sessions Today"
          value={sessions.length}
          icon={Activity}
          accent="primary"
        />
        <StatsCard
          title="Completion Rate"
          value={`${completionRate}%`}
          icon={TrendingUp}
          accent="success"
        />
        {tier === "power" && (
          <>
            <StatsCard
              title="Reports Generated"
              value={reports.length}
              icon={FileText}
              accent="accent"
            />
            <StatsCard
              title="Automations Found"
              value={reports.reduce((acc, r) => acc + ((r.suggested_automations as string[]) || []).length, 0)}
              icon={Zap}
              accent="warning"
            />
          </>
        )}
      </div>

      {/* Desktop panels (only render in Tauri) */}
      <DesktopStatusPanel />
      <DesktopCoachingPanel />

      {/* Content grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentSessions sessions={sessions.slice(0, 8)} />
        </div>
        <div>
          <QuickActions latestReport={reports[0]} />
        </div>
      </div>
    </div>
    </>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}
