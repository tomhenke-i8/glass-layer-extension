/**
 * Stripe Tier Logic Tests
 * Validates tier resolution, pricing data integrity, and product mapping.
 */
import { describe, it, expect } from "vitest";
import { TIERS, getTierByProductId, type TierId } from "@/lib/stripe-tiers";

describe("Stripe Tiers", () => {
  it("has exactly 3 tiers (starter, pro, turnkey)", () => {
    expect(Object.keys(TIERS)).toEqual(["starter", "pro", "turnkey"]);
  });

  it("every tier has required fields", () => {
    for (const [key, tier] of Object.entries(TIERS)) {
      expect(tier.id).toBe(key);
      expect(tier.name).toBeTruthy();
      expect(tier.price).toMatch(/^\$/);
      expect(tier.product_id).toMatch(/^prod_/);
      expect(tier.price_id).toMatch(/^price_/);
      expect(tier.features.length).toBeGreaterThan(0);
    }
  });

  it("no duplicate product_ids", () => {
    const ids = Object.values(TIERS).map(t => t.product_id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("no duplicate price_ids", () => {
    const ids = Object.values(TIERS).map(t => t.price_id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("getTierByProductId resolves all tiers correctly", () => {
    expect(getTierByProductId(TIERS.starter.product_id)).toBe("starter");
    expect(getTierByProductId(TIERS.pro.product_id)).toBe("pro");
    expect(getTierByProductId(TIERS.turnkey.product_id)).toBe("turnkey");
  });

  it("getTierByProductId returns 'free' for unknown product", () => {
    expect(getTierByProductId("prod_unknown_123")).toBe("free");
    expect(getTierByProductId("")).toBe("free");
  });

  it("pro tier is marked popular", () => {
    expect(TIERS.pro.popular).toBe(true);
    expect((TIERS.starter as any).popular).toBeFalsy();
  });

  it("price ordering is starter < pro < turnkey", () => {
    const parse = (p: string) => parseInt(p.replace("$", ""));
    expect(parse(TIERS.starter.price)).toBeLessThan(parse(TIERS.pro.price));
    expect(parse(TIERS.pro.price)).toBeLessThan(parse(TIERS.turnkey.price));
  });
});
