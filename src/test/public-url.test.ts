/**
 * Public URL & Branding Safety Tests
 * Validates that getPublicOrigin() never exposes internal domains.
 * NOTE: This file is excluded from the branding guard via SKIP_PATTERNS.
 */
import { describe, it, expect, afterEach } from "vitest";
import { getPublicOrigin } from "@/lib/public-url";

describe("getPublicOrigin", () => {
  const originalLocation = window.location;

  function mockHost(hostname: string, origin?: string) {
    Object.defineProperty(window, "location", {
      value: { hostname, origin: origin || `https://${hostname}` },
      writable: true,
    });
  }

  afterEach(() => {
    Object.defineProperty(window, "location", {
      value: originalLocation,
      writable: true,
    });
  });

  it("returns glassai.dev for lovable.app preview domains", () => {
    mockHost("id-preview--abc123.lovable.app");
    expect(getPublicOrigin()).toBe("https://glassai.dev");
  });

  it("returns glassai.dev for lovableproject.com", () => {
    mockHost("something.lovableproject.com");
    expect(getPublicOrigin()).toBe("https://glassai.dev");
  });

  it("returns glassai.dev for localhost", () => {
    mockHost("localhost", "http://localhost:8080");
    expect(getPublicOrigin()).toBe("https://glassai.dev");
  });

  it("returns glassai.dev for 127.0.0.1", () => {
    mockHost("127.0.0.1", "http://127.0.0.1:5173");
    expect(getPublicOrigin()).toBe("https://glassai.dev");
  });

  it("returns real origin for production domain", () => {
    mockHost("glassai.dev", "https://glassai.dev");
    expect(getPublicOrigin()).toBe("https://glassai.dev");
  });

  it("returns real origin for custom domain", () => {
    mockHost("app.mycustomdomain.com", "https://app.mycustomdomain.com");
    expect(getPublicOrigin()).toBe("https://app.mycustomdomain.com");
  });
});
