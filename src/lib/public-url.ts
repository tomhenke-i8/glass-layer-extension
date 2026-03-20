/**
 * Returns the canonical public-facing origin for user-visible links.
 *
 * In production (glassai.dev or any custom domain) it returns the real origin.
 * In preview / staging environments (lovable.app, lovableproject.com, localhost)
 * it falls back to the hard-coded production domain so that every share link,
 * booking embed, and invite URL always shows the branded domain.
 *
 * Usage:
 *   import { getPublicOrigin } from "@/lib/public-url";
 *   const link = `${getPublicOrigin()}/tribute/${slug}`;
 */

const PRODUCTION_ORIGIN = "https://glassai.dev";

const INTERNAL_PATTERNS = [
  "lovable.app",
  "lovableproject.com",
  "localhost",
  "127.0.0.1",
];

export function getPublicOrigin(): string {
  if (typeof window === "undefined") return PRODUCTION_ORIGIN;

  const host = window.location.hostname;

  // If we're on any internal/preview domain, return the production origin
  if (INTERNAL_PATTERNS.some((p) => host.includes(p))) {
    return PRODUCTION_ORIGIN;
  }

  // Otherwise we're on a real domain — use it as-is
  return window.location.origin;
}
