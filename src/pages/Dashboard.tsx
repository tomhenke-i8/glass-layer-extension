import { useState } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useUserTier } from "@/hooks/useUserTier";
import { useTierCelebration } from "@/hooks/useTierCelebration";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { usePersona } from "@/hooks/usePersona";
import type { Persona } from "@/hooks/usePersona";
import PersonaSelector from "@/components/onboarding/PersonaSelector";
import PersonalHome from "@/components/home/PersonalHome";
import ProfessionalHome from "@/components/home/ProfessionalHome";
import OpenClawHome from "@/components/home/OpenClawHome";
import { HubHandoffBanner } from "@/components/HubHandoffBanner";

export default function Dashboard() {
  const { user } = useAuth();
  const { tier } = useUserTier();
  useTierCelebration();
  usePageTitle("Dashboard");
  const { preferences, isLoading: prefsLoading } = useUserPreferences();
  const { persona, setPersona, isLoading: personaLoading } = usePersona();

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

  const [personaSaving, setPersonaSaving] = useState(false);

  // Check if user has explicitly chosen a persona
  // The DB defaults persona to "personal", so we use a separate flag
  const hasExplicitlyChosenPersona = localStorage.getItem("glass-persona-chosen") === "true";

  const handlePersonaSelect = async (p: Persona) => {
    setPersonaSaving(true);
    try {
      await setPersona(p);
      localStorage.setItem("glass-persona-chosen", "true");
    } finally {
      setPersonaSaving(false);
    }
  };

  // Loading state
  if (prefsLoading || personaLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Step 1: First-time users pick their persona FIRST
  if (!hasExplicitlyChosenPersona) {
    return <PersonaSelector onSelect={handlePersonaSelect} isSaving={personaSaving} />;
  }

  // Step 2: Go straight to persona-specific home — no empty shell
  const HomeComponent = persona === "openclaw" ? OpenClawHome
    : persona === "professional" ? ProfessionalHome
    : PersonalHome;

  return (
    <>
      <HubHandoffBanner />
      <HomeComponent displayName={profile?.display_name || undefined} />
    </>
  );
}
