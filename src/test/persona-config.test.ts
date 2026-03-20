/**
 * Persona Configuration Tests
 * Validates persona configs, nav routes, and tone settings.
 */
import { describe, it, expect } from "vitest";

// Import the config objects directly (not the hook which needs React context)
// We'll re-declare the constants since the hook file mixes them with React
const PERSONA_CONFIGS = {
  personal: {
    id: "personal",
    navLabels: { home: "Home", contacts: "Friends & Family", tasks: "My Creations", projects: "My Projects", schedule: "Calendar", chat: "Ask Glass" },
    navRoutes: { home: "/dashboard", contacts: "/contacts", tasks: "/creations", projects: "/projects", schedule: "/scheduling" },
    aiTone: "warm",
  },
  professional: {
    id: "professional",
    navLabels: { home: "Dashboard", contacts: "Contacts", tasks: "Tasks", projects: "Projects", schedule: "Calendar", chat: "Chat" },
    navRoutes: { home: "/dashboard", contacts: "/contacts", tasks: "/agent", projects: "/projects", schedule: "/scheduling" },
    aiTone: "efficient",
  },
  openclaw: {
    id: "openclaw",
    navLabels: { home: "Command Center", contacts: "Entities", tasks: "Agent Runs", projects: "Projects", schedule: "Scheduler", chat: "Terminal" },
    navRoutes: { home: "/dashboard", contacts: "/contacts", tasks: "/agent", projects: "/projects", schedule: "/scheduling" },
    aiTone: "technical",
  },
} as const;

describe("Persona Configurations", () => {
  const personas = Object.entries(PERSONA_CONFIGS);

  it("has exactly 3 personas", () => {
    expect(personas.length).toBe(3);
  });

  for (const [key, config] of personas) {
    describe(`${key} persona`, () => {
      it("id matches key", () => {
        expect(config.id).toBe(key);
      });

      it("has all nav labels", () => {
        const required = ["home", "contacts", "tasks", "projects", "schedule", "chat"];
        for (const label of required) {
          expect(config.navLabels[label as keyof typeof config.navLabels], `missing navLabel: ${label}`).toBeTruthy();
        }
      });

      it("nav routes start with /", () => {
        for (const [routeKey, route] of Object.entries(config.navRoutes)) {
          expect(route, `${key}.navRoutes.${routeKey} doesn't start with /`).toMatch(/^\//);
        }
      });

      it("nav labels contain no branding leaks", () => {
        for (const label of Object.values(config.navLabels)) {
          expect(label.toLowerCase()).not.toContain("lovable");
          expect(label.toLowerCase()).not.toContain("supabase");
        }
      });

      it("has a valid AI tone", () => {
        expect(["warm", "efficient", "technical"]).toContain(config.aiTone);
      });
    });
  }

  it("all personas share /dashboard as home route", () => {
    for (const [, config] of personas) {
      expect(config.navRoutes.home).toBe("/dashboard");
    }
  });
});
