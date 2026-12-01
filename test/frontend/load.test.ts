import { describe, expect, it } from "vitest";
import {
  capacityPercent,
  capacitySummary,
  loadChipClass,
  loadWord,
  planState,
  postponeBadge,
  targetLoad,
  targetSummary,
} from "../../public/js/lib/load.js";

describe("load vocabulary", () => {
  it("words every server load state, including off", () => {
    expect(loadWord("ok")).toBe("On track");
    expect(loadWord("high")).toBe("High");
    expect(loadWord("over")).toBe("Over");
    expect(loadWord("off")).toBe("Off");
    expect(loadWord("anything")).toBe("Unknown");
    expect(loadWord(null)).toBe("Unknown");
  });

  it("maps loads to chip modifiers", () => {
    expect(loadChipClass("ok")).toBe("chip--ok");
    expect(loadChipClass("high")).toBe("chip--high");
    expect(loadChipClass("over")).toBe("chip--over");
    expect(loadChipClass("off")).toBe("chip--off");
    expect(loadChipClass(null)).toBe("chip--muted");
  });

  it("clamps the progress value and treats no availability as full when work exists", () => {
    expect(capacityPercent(210, 420)).toBe(50);
    expect(capacityPercent(450, 420)).toBe(100);
    expect(capacityPercent(0, 420)).toBe(0);
    expect(capacityPercent(30, 0)).toBe(100);
    expect(capacityPercent(0, 0)).toBe(0);
    expect(capacityPercent(-10, 420)).toBe(0);
  });

  it("adds the unestimated count to the capacity figure", () => {
    expect(capacitySummary(210, 420)).toBe("3h 30m of 7h");
    expect(capacitySummary(210, 420, 2)).toBe("3h 30m of 7h · +2 unestimated");
    expect(capacitySummary(0, 0)).toBe("0m of 0m");
  });

  it("reads lane meters against the weekly target", () => {
    expect(targetSummary(330, 420)).toBe("5h 30m / 7h");
    expect(targetLoad(0, 420)).toBe("off");
    expect(targetLoad(300, 420)).toBe("ok");
    expect(targetLoad(384, 420)).toBe("high"); // above 90%
    expect(targetLoad(421, 420)).toBe("over");
    expect(targetLoad(30, 0)).toBe("over");
    expect(targetLoad(0, 0)).toBe("off");
  });

  it("labels the plan state and the postpone badge", () => {
    expect(planState(null)).toBe("Draft");
    expect(planState("2026-11-30T17:04:00.000Z")).toBe("Committed");
    expect(postponeBadge(0)).toBe("");
    expect(postponeBadge(1)).toBe("");
    expect(postponeBadge(2)).toBe("↻2");
    expect(postponeBadge(null)).toBe("");
  });
});
