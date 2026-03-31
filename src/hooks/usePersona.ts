import { useUserPreferences } from "@/hooks/useUserPreferences";
import { useMemo, useCallback } from "react";

export type Persona = "personal" | "professional" | "openclaw";
export type LifeContext = "personal" | "work";
export type ProfessionalFlavor = "general" | "benefits-broker";

export interface PersonaConfig {
  id: Persona;
  label: string;
  tagline: string;
  navLabels: {
    home: string;
    contacts: string;
    tasks: string;
    projects: string;
    schedule: string;
    chat: string;
  };
  navRoutes: {
    home: string;
    contacts: string;
    tasks: string;
    projects: string;
    schedule: string;
  };
  aiTone: "warm" | "efficient" | "technical";
  accentHue: number;
  searchPlaceholder: string;
}

const PERSONA_CONFIGS: Record<Persona, PersonaConfig> = {
  personal: {
    id: "personal",
    label: "Personal",
    tagline: "Glass helps you live better",
    navLabels: {
      home: "Home",
      contacts: "Friends & Family",
      tasks: "My Creations",
      projects: "My Projects",
      schedule: "Calendar",
      chat: "Ask Glass",
    },
    navRoutes: {
      home: "/dashboard",
      contacts: "/contacts",
      tasks: "/creations",
      projects: "/projects",
      schedule: "/scheduling",
    },
    aiTone: "warm",
    accentHue: 270,
    searchPlaceholder: "What do you need help with today?",
  },
  professional: {
    id: "professional",
    label: "Professional",
    tagline: "Glass helps you work better",
    navLabels: {
      home: "Dashboard",
      contacts: "Contacts",
      tasks: "Tasks",
      projects: "Projects",
      schedule: "Calendar",
      chat: "Chat",
    },
    navRoutes: {
      home: "/dashboard",
      contacts: "/contacts",
      tasks: "/agent",
      projects: "/projects",
      schedule: "/scheduling",
    },
    aiTone: "efficient",
    accentHue: 174,
    searchPlaceholder: "What do you need done? e.g. 'Follow up with Sarah'",
  },
  openclaw: {
    id: "openclaw",
    label: "OpenClaw Mode",
    tagline: "The full engine, no guardrails hidden",
    navLabels: {
      home: "Command Center",
      contacts: "Entities",
      tasks: "Agent Runs",
      projects: "Projects",
      schedule: "Scheduler",
      chat: "Terminal",
    },
    navRoutes: {
      home: "/dashboard",
      contacts: "/contacts",
      tasks: "/agent",
      projects: "/projects",
      schedule: "/scheduling",
    },
    aiTone: "technical",
    accentHue: 0,
    searchPlaceholder: "Define goal for agent execution...",
  },
};

// Professional flavor presets
export interface FlavorConfig {
  id: ProfessionalFlavor;
  label: string;
  tagline: string;
  industryKeywords: string[];
}

export const PROFESSIONAL_FLAVORS: Record<ProfessionalFlavor, FlavorConfig> = {
  general: {
    id: "general",
    label: "General",
    tagline: "Glass helps you work better",
    industryKeywords: [],
  },
  "benefits-broker": {
    id: "benefits-broker",
    label: "Benefits Broker",
    tagline: "Glass for employee benefits professionals",
    industryKeywords: [
      "open enrollment", "plan comparison", "carrier portal", "COBRA",
      "ACA compliance", "benefits administration", "census data",
      "renewal negotiation", "stop-loss", "SPD", "MLR rebate",
    ],
  },
};

export function usePersona() {
  const { preferences, savePreferences, isLoading } = useUserPreferences();

  const persona: Persona = (preferences?.persona as Persona) || "personal";
  const activeContext: LifeContext = (preferences?.active_context as LifeContext) || "personal";

  // Professional flavor stored in preferences metadata or defaults to general
  const professionalFlavor: ProfessionalFlavor = useMemo(() => {
    if (persona !== "professional") return "general";
    // Stored in localStorage for now — can be moved to preferences later
    const stored = localStorage.getItem("glass-professional-flavor");
    if (stored === "benefits-broker") return "benefits-broker";
    return "general";
  }, [persona]);

  const config = useMemo(() => PERSONA_CONFIGS[persona], [persona]);
  const flavorConfig = useMemo(() => PROFESSIONAL_FLAVORS[professionalFlavor], [professionalFlavor]);

  const setPersona = useCallback(
    async (newPersona: Persona) => {
      await savePreferences({
        persona: newPersona,
        active_context: newPersona === "personal" ? "personal" : "work",
      } as any);
    },
    [savePreferences]
  );

  const toggleContext = useCallback(async () => {
    const next = activeContext === "work" ? "personal" : "work";
    await savePreferences({ active_context: next } as any);
  }, [activeContext, savePreferences]);

  const setContext = useCallback(
    async (ctx: LifeContext) => {
      await savePreferences({ active_context: ctx } as any);
    },
    [savePreferences]
  );

  const needsPersonaSelection = !isLoading && preferences && !preferences.persona;

  return {
    persona,
    activeContext,
    config,
    flavorConfig,
    professionalFlavor,
    allConfigs: PERSONA_CONFIGS,
    setPersona,
    toggleContext,
    setContext,
    needsPersonaSelection,
    isLoading,
  };
}
