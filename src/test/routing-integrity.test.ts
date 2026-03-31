/**
 * Routing Integrity Tests
 * Validates that all routes defined in App.tsx are non-empty, 
 * properly formatted, and have no duplicates.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";

const ROOT = join(__dirname, "../..");
const appContent = readFileSync(join(ROOT, "src/App.tsx"), "utf-8");

// Extract all route paths from <Route path="..." /> patterns
const routeMatches = appContent.matchAll(/path="([^"]+)"/g);
const routes = [...routeMatches].map(m => m[1]);

describe("Routing Integrity", () => {
  it("finds routes in App.tsx", () => {
    expect(routes.length).toBeGreaterThan(20);
    console.log(`\n🛤️  Found ${routes.length} routes in App.tsx`);
  });

  it("all routes start with / or are wildcards", () => {
    for (const route of routes) {
      expect(
        route.startsWith("/") || route === "*",
        `Route "${route}" doesn't start with /`
      ).toBe(true);
    }
  });

  it("no duplicate routes", () => {
    const dupes = routes.filter((r, i) => routes.indexOf(r) !== i);
    if (dupes.length > 0) console.error("Duplicate routes:", dupes);
    expect(dupes).toHaveLength(0);
  });

  it("critical routes exist", () => {
    const critical = [
      "/dashboard",
      "/auth",
      "/chat",
      "/settings",
      "/contacts",
      "/projects",
      "/agent",
      "/campaigns",
      "/scheduling",
    ];
    for (const route of critical) {
      expect(routes, `Missing critical route: ${route}`).toContain(route);
    }
  });

  it("no routes contain branding leaks", () => {
    for (const route of routes) {
      expect(route.toLowerCase()).not.toContain("lovable");
      expect(route.toLowerCase()).not.toContain("supabase");
    }
  });

  it("has a 404 catch-all route", () => {
    expect(routes).toContain("*");
  });

  it("public routes exist (no auth required)", () => {
    // These should be accessible without login
    const publicRoutes = ["/auth", "/s/:slug", "/book/:slug"];
    for (const route of publicRoutes) {
      expect(routes, `Missing public route: ${route}`).toContain(route);
    }
  });
});
