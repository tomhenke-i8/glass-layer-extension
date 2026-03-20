/**
 * Session Protocol Logic Tests
 * Validates trigger phrase detection and payload structure.
 */
import { describe, it, expect } from "vitest";
import { isProtocolTrigger, PROTOCOL_TRIGGERS, type SessionProtocolPayload } from "@/lib/session-protocol";

describe("Session Protocol", () => {
  describe("Protocol Triggers", () => {
    it("has at least 4 trigger phrases", () => {
      expect(PROTOCOL_TRIGGERS.length).toBeGreaterThanOrEqual(4);
    });

    it("detects all exact trigger phrases", () => {
      for (const trigger of PROTOCOL_TRIGGERS) {
        expect(isProtocolTrigger(trigger)).toBe(true);
      }
    });

    it("is case-insensitive", () => {
      expect(isProtocolTrigger("RUN PROTOCOL")).toBe(true);
      expect(isProtocolTrigger("End Session")).toBe(true);
      expect(isProtocolTrigger("SAVE SESSION")).toBe(true);
    });

    it("detects triggers within longer messages", () => {
      expect(isProtocolTrigger("Hey, can you run protocol for today?")).toBe(true);
      expect(isProtocolTrigger("Let's end session now")).toBe(true);
    });

    it("rejects non-trigger messages", () => {
      expect(isProtocolTrigger("hello")).toBe(false);
      expect(isProtocolTrigger("how are you")).toBe(false);
      expect(isProtocolTrigger("protocol for the project")).toBe(false);
    });

    it("handles edge cases", () => {
      expect(isProtocolTrigger("")).toBe(false);
      expect(isProtocolTrigger("   ")).toBe(false);
    });
  });

  describe("Payload Structure", () => {
    it("can construct a valid payload", () => {
      const payload: SessionProtocolPayload = {
        session_title: "Test Session",
        summary: "Worked on tests",
        topics: ["testing", "quality"],
        decisions_made: [{ decision: "Use Vitest", rationale: "Already installed" }],
        files_changed: ["src/test/example.test.ts"],
        requests_log: [{ request: "Add tests", status: "done" }],
        raw_transcript: "user said stuff",
        pending_tasks: [{ task: "Deploy", status: "todo" }],
        features_documented: [{ feature: "Auth", status: "wired" }],
        changes_made: [{ change: "Added test suite", files: ["src/test/"] }],
        next_session_context: "Continue testing",
      };

      expect(payload.session_title).toBeTruthy();
      expect(payload.topics.length).toBeGreaterThan(0);
      expect(payload.decisions_made.length).toBeGreaterThan(0);
    });
  });
});
