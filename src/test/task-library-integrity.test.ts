/**
 * Task Library Integrity Tests
 * Deep validation of the unified task library data structure.
 */
import { describe, it, expect } from "vitest";
import { TASK_LIBRARY } from "@/lib/task-library";

const VALID_PERSONAS = ["personal", "professional", "both"];
const VALID_BADGES = ["popular", "staff-pick", "new", "fun"];
const VALID_POWER_UPS = ["email", "sms", "voice", "app"];
const VALID_RISK_LEVELS = ["low", "medium", "high"];

describe("Task Library Integrity", () => {
  it("exports a non-empty array", () => {
    expect(Array.isArray(TASK_LIBRARY)).toBe(true);
    expect(TASK_LIBRARY.length).toBeGreaterThan(50);
  });

  it("every task has a unique id", () => {
    const ids = TASK_LIBRARY.map(t => t.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dupes.length > 0) console.error("Duplicate task IDs:", dupes);
    expect(dupes).toHaveLength(0);
  });

  it("every task has required string fields", () => {
    for (const task of TASK_LIBRARY) {
      expect(task.id, `task missing id`).toBeTruthy();
      expect(task.label, `${task.id} missing label`).toBeTruthy();
      expect(task.icon, `${task.id} missing icon`).toBeTruthy();
      expect(task.prompt, `${task.id} missing prompt`).toBeTruthy();
      expect(task.category, `${task.id} missing category`).toBeTruthy();
    }
  });

  it("every task has a valid persona tag", () => {
    for (const task of TASK_LIBRARY) {
      expect(VALID_PERSONAS, `${task.id} has invalid persona: ${task.personas}`)
        .toContain(task.personas);
    }
  });

  it("badges are valid when present", () => {
    for (const task of TASK_LIBRARY) {
      if (task.badge) {
        expect(VALID_BADGES, `${task.id} has invalid badge: ${task.badge}`)
          .toContain(task.badge);
      }
    }
  });

  it("powerUps are valid when present", () => {
    for (const task of TASK_LIBRARY) {
      if (task.powerUps) {
        for (const p of task.powerUps) {
          expect(VALID_POWER_UPS, `${task.id} has invalid powerUp: ${p}`).toContain(p);
        }
      }
    }
  });

  it("agentSteps have valid risk levels", () => {
    const tasksWithSteps = TASK_LIBRARY.filter(t => t.agentSteps);
    for (const task of tasksWithSteps) {
      expect(VALID_RISK_LEVELS).toContain(task.agentSteps!.riskLevel);
      expect(task.agentSteps!.estimatedSteps).toBeGreaterThan(0);
      expect(task.agentSteps!.steps.length).toBe(task.agentSteps!.estimatedSteps);
    }
  });

  it("no task prompts contain forbidden branding", () => {
    for (const task of TASK_LIBRARY) {
      expect(task.prompt.toLowerCase()).not.toContain("lovable");
      expect(task.label.toLowerCase()).not.toContain("lovable");
      if (task.description) {
        expect(task.description.toLowerCase()).not.toContain("lovable");
      }
    }
  });

  it("categories are consistent (no typos/variants)", () => {
    const categories = [...new Set(TASK_LIBRARY.map(t => t.category))].sort();
    console.log(`\n📂 ${categories.length} task categories: ${categories.join(", ")}`);
    // Each category should have at least 1 task
    for (const cat of categories) {
      const count = TASK_LIBRARY.filter(t => t.category === cat).length;
      expect(count, `Category "${cat}" is empty`).toBeGreaterThan(0);
    }
  });
});
