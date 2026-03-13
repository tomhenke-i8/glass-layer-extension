import { useUserPreferences } from "@/hooks/useUserPreferences";
import { useMemo, useCallback } from "react";

export type Persona = "personal" | "professional" | "openclaw";
export type LifeContext = "personal" | "work";

export interface PersonaConfig {
  id: Persona;
  label: string;
  tagline: string;
  navLabels: {
    home: string;
    contacts: string;
    tasks: string;
    schedule: string;
    chat: string;
  };
  aiTone: "warm" | "efficient" | "technical";
  accentHue: number; // HSL hue for theming
  searchPlaceholder: string;
}

const PERSONA_CONFIGS: Record<Persona, PersonaConfig> = {
  personal: {
    id: "personal",
    label: "Personal",
    tagline: "Glass helps you live better",
    navLabels: {
      home: "Home",
      contacts: "People",
      tasks: "Do",
      schedule: "Schedule",
      chat: "Ask Glass",
    },
    aiTone: "warm",
    accentHue: 270, // purple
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
      schedule: "Calendar",
      chat: "Chat",
    },
    aiTone: "efficient",
    accentHue: 174, // teal (current)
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
      schedule: "Scheduler",
      chat: "Terminal",
    },
    aiTone: "technical",
    accentHue: 0, // red
    searchPlaceholder: "Define goal for agent execution...",
  },
};

export function usePersona() {
  const { preferences, savePreferences, isLoading } = useUserPreferences();

  const persona: Persona = (preferences?.persona as Persona) || "personal";
  const activeContext: LifeContext = (preferences?.active_context as LifeContext) || "personal";

  const config = useMemo(() => PERSONA_CONFIGS[persona], [persona]);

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
    allConfigs: PERSONA_CONFIGS,
    setPersona,
    toggleContext,
    setContext,
    needsPersonaSelection,
    isLoading,
  };
}
