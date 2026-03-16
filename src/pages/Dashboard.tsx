import { usePageTitle } from "@/hooks/usePageTitle";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useUserTier } from "@/hooks/useUserTier";
import { useTierCelebration } from "@/hooks/useTierCelebration";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { usePersona } from "@/hooks/usePersona";
import { useIsBrowsing } from "@/components/BrowsableRoute";
import PersonalHome from "@/components/home/PersonalHome";
import ProfessionalHome from "@/components/home/ProfessionalHome";
import OpenClawHome from "@/components/home/OpenClawHome";
import { HubHandoffBanner } from "@/components/HubHandoffBanner";
import FirstRunTour from "@/components/onboarding/FirstRunTour";

export default function Dashboard() {
  const { user } = useAuth();
  const isBrowsing = useIsBrowsing();
  usePageTitle("Dashboard");

  // Only run authenticated hooks when logged in
  const { tier } = useUserTier();
  if (!isBrowsing) useTierCelebration();
  const { preferences, isLoading: prefsLoading } = useUserPreferences();
  const { persona, isLoading: personaLoading } = usePersona();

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

  // If browsing (unauthenticated), show PersonalHome with demo feel
  if (isBrowsing) {
    return <PersonalHome displayName={undefined} />;
  }

  // Loading state for authenticated users
  if (prefsLoading || personaLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const HomeComponent = persona === "openclaw" ? OpenClawHome
    : persona === "professional" ? ProfessionalHome
    : PersonalHome;

  return (
    <>
      <FirstRunTour />
      <HubHandoffBanner />
      <HomeComponent displayName={profile?.display_name || undefined} />
    </>
  );
}
