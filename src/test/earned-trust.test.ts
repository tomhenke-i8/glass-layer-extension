/**
 * Earned Trust Consent Engine Logic Tests
 * Validates tier promotion thresholds and logic.
 */
import { describe, it, expect } from "vitest";
import type { ConsentTier } from "@/hooks/useEarnedTrust";

// Re-implement the pure logic for testing (extracted from the hook)
const THRESHOLDS = {
  notify: 3,
  auto: 7,
  scheduled: 10,
};

interface TrustScore {
  task_type: string;
  successful_runs: number;
  consent_tier: ConsentTier;
}

function getSuggestedTier(score: TrustScore) {
  const { successful_runs, consent_tier, task_type } = score;

  if (consent_tier === "confirm" && successful_runs >= THRESHOLDS.notify) {
    return { taskType: task_type, currentTier: "confirm", suggestedTier: "notify", successfulRuns: successful_runs };
  }
  if (consent_tier === "notify" && successful_runs >= THRESHOLDS.auto) {
    return { taskType: task_type, currentTier: "notify", suggestedTier: "auto", successfulRuns: successful_runs };
  }
  if (consent_tier === "auto" && successful_runs >= THRESHOLDS.scheduled) {
    return { taskType: task_type, currentTier: "auto", suggestedTier: "scheduled", successfulRuns: successful_runs };
  }
  return null;
}

describe("Earned Trust Engine", () => {
  describe("Tier Promotion Thresholds", () => {
    it("no promotion below threshold", () => {
      expect(getSuggestedTier({ task_type: "test", successful_runs: 2, consent_tier: "confirm" })).toBeNull();
    });

    it("promotes confirm → notify at 3 runs", () => {
      const result = getSuggestedTier({ task_type: "email-send", successful_runs: 3, consent_tier: "confirm" });
      expect(result?.suggestedTier).toBe("notify");
    });

    it("promotes notify → auto at 7 runs", () => {
      const result = getSuggestedTier({ task_type: "email-send", successful_runs: 7, consent_tier: "notify" });
      expect(result?.suggestedTier).toBe("auto");
    });

    it("promotes auto → scheduled at 10 runs", () => {
      const result = getSuggestedTier({ task_type: "email-send", successful_runs: 10, consent_tier: "auto" });
      expect(result?.suggestedTier).toBe("scheduled");
    });

    it("no promotion beyond scheduled", () => {
      expect(getSuggestedTier({ task_type: "test", successful_runs: 100, consent_tier: "scheduled" })).toBeNull();
    });

    it("doesn't skip tiers (confirm can't go straight to auto)", () => {
      // Even with 100 runs, confirm only suggests notify
      const result = getSuggestedTier({ task_type: "test", successful_runs: 100, consent_tier: "confirm" });
      expect(result?.suggestedTier).toBe("notify");
    });
  });

  describe("Consent Tier ordering", () => {
    const tiers: ConsentTier[] = ["confirm", "notify", "auto", "scheduled"];

    it("has 4 tiers in progressive order", () => {
      expect(tiers.length).toBe(4);
    });

    it("each tier threshold is higher than the previous", () => {
      expect(THRESHOLDS.notify).toBeLessThan(THRESHOLDS.auto);
      expect(THRESHOLDS.auto).toBeLessThan(THRESHOLDS.scheduled);
    });
  });
});
