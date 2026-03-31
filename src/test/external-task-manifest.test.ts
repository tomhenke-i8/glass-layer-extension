/**
 * External Task Manifest Contract Tests
 * Validates that all satellite tool integrations have valid contracts.
 */
import { describe, it, expect } from "vitest";
import { EXTERNAL_TASKS, type ExternalTaskManifest } from "@/lib/external-task-manifest";

const VALID_LAUNCH_MODES = ["iframe", "tab", "embedded"];
const VALID_OUTPUT_FORMATS = ["markdown", "json", "pdf_url", "html"];
const VALID_PERSONAS = ["personal", "professional", "both"];

describe("External Task Manifest", () => {
  it("exports a non-empty array", () => {
    expect(Array.isArray(EXTERNAL_TASKS)).toBe(true);
    expect(EXTERNAL_TASKS.length).toBeGreaterThan(0);
  });

  it("every manifest has unique id", () => {
    const ids = EXTERNAL_TASKS.map(t => t.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(dupes).toHaveLength(0);
  });

  it("every manifest has valid integration config", () => {
    for (const task of EXTERNAL_TASKS) {
      expect(task.integration, `${task.id} missing integration`).toBeDefined();
      expect(task.integration.sourceProject, `${task.id} missing sourceProject`).toBeTruthy();
      expect(task.integration.toolUrl, `${task.id} missing toolUrl`).toBeTruthy();
      expect(VALID_LAUNCH_MODES, `${task.id} invalid launchMode`)
        .toContain(task.integration.launchMode);
    }
  });

  it("toolUrls are valid URLs", () => {
    for (const task of EXTERNAL_TASKS) {
      expect(() => new URL(task.integration.toolUrl)).not.toThrow();
    }
  });

  it("output formats are valid when specified", () => {
    for (const task of EXTERNAL_TASKS) {
      if (task.integration.outputFormat) {
        expect(VALID_OUTPUT_FORMATS).toContain(task.integration.outputFormat);
      }
    }
  });

  it("personas are valid", () => {
    for (const task of EXTERNAL_TASKS) {
      expect(VALID_PERSONAS).toContain(task.personas);
    }
  });

  it("required inputs have complete definitions", () => {
    for (const task of EXTERNAL_TASKS) {
      if (task.inputs?.required) {
        for (const input of task.inputs.required) {
          expect(input.key, `${task.id} input missing key`).toBeTruthy();
          expect(input.label, `${task.id} input missing label`).toBeTruthy();
          expect(input.type, `${task.id} input missing type`).toBeTruthy();
        }
      }
    }
  });

  it("no manifest contains forbidden branding", () => {
    for (const task of EXTERNAL_TASKS) {
      expect(task.label.toLowerCase()).not.toContain("lovable");
      if (task.description) {
        expect(task.description.toLowerCase()).not.toContain("lovable");
      }
    }
  });
});
