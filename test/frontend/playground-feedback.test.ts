import { describe, expect, it } from "vitest";
import { buildFeedback } from "../../public/playground/feedback.js";

const screens = [
  { id: "today", label: "Daily command centre" },
  { id: "week", label: "Weekly project swimlane" },
];

const paneA = {
  pane: "Pane A",
  direction: "a",
  directionName: "Premium dark command centre",
  scheme: "dark",
  mix: { palette: "a", type: "a", density: "a", surface: "a", controls: "a", nav: "a", charts: "a" },
};

const paneB = {
  pane: "Pane B",
  direction: "b",
  directionName: "Modern light workspace",
  scheme: "light",
  mix: { palette: "c", type: "b", density: "a", surface: "b", controls: "a", nav: "b", charts: "b" },
};

describe("buildFeedback", () => {
  it("renders the header, mix table and an empty-notes marker", () => {
    const md = buildFeedback({
      screen: "today",
      screenLabel: "Daily command centre",
      panes: [paneA, paneB],
      notes: [],
      screens,
    });

    expect(md.startsWith("# Personal OS design feedback\n")).toBe(true);
    expect(md).toContain("**Screen:** Daily command centre (`today`)");
    expect(md).toContain(
      "**Directions in view:** a — Premium dark command centre; b — Modern light workspace",
    );
    expect(md).toContain("| Pane | Direction | Scheme | Palette | Typography | Density | Surfaces | Controls | Navigation | Charts |");
    expect(md).toContain(
      "| Pane A | a — Premium dark command centre | dark | A | A | A | A | A | A | A |",
    );
    expect(md).toContain(
      "| Pane B | b — Modern light workspace | light | C | B | A | B | A | B | B |",
    );
    expect(md).toContain("## Notes");
    expect(md).toContain("_No notes yet._");
    expect(md.endsWith("\n")).toBe(true);
    expect(md).not.toMatch(/\n{3,}/);
  });

  it("groups notes under their screen in the given order and drops blank ones", () => {
    const md = buildFeedback({
      screen: "week",
      screenLabel: "Weekly project swimlane",
      panes: [paneA],
      notes: [
        { direction: "b", directionName: "Modern light workspace", screen: "week", screenLabel: "Weekly project swimlane", text: "  Lanes read well.  " },
        { direction: "a", directionName: "Premium dark command centre", screen: "today", screenLabel: "Daily command centre", text: "First line.\nSecond line." },
        { direction: "a", directionName: "Premium dark command centre", screen: "today", screenLabel: "Daily command centre", text: "   " },
      ],
      screens,
    });

    expect(md).not.toContain("_No notes yet._");
    // "today" comes before "week" in `screens`, so its notes are printed first.
    const todayAt = md.indexOf("### Daily command centre");
    const weekAt = md.indexOf("### Weekly project swimlane");
    expect(todayAt).toBeGreaterThan(-1);
    expect(weekAt).toBeGreaterThan(todayAt);
    expect(md).toContain("**a — Premium dark command centre**");
    expect(md).toContain("First line.\n\nSecond line.");
    expect(md).toContain("**b — Modern light workspace**");
    expect(md.indexOf("Lanes read well.")).toBeGreaterThan(weekAt);
    // Blank notes never produce a heading for their direction.
    expect(md.match(/\*\*a — Premium dark command centre\*\*/g)?.length).toBe(1);
  });

  it("sends notes for unknown screens to an Other section", () => {
    const md = buildFeedback({
      screen: "projects",
      screenLabel: "Project register",
      panes: [paneA],
      notes: [
        { direction: "d", directionName: "Glass futuristic workspace", screen: "settings", screenLabel: "Navigation and settings", text: "Sidebar feels heavy." },
      ],
      screens,
    });

    expect(md).toContain("### Other");
    expect(md).toContain("**d — Glass futuristic workspace**");
    expect(md).toContain("Sidebar feels heavy.");
    expect(md).not.toContain("### Navigation and settings");
  });

  it("escapes nothing but keeps pipe-safe table cells for the mix", () => {
    const md = buildFeedback({
      screen: "today",
      screenLabel: "Daily command centre",
      panes: [{ ...paneA, mix: { ...paneA.mix, palette: undefined } }],
      notes: [],
      screens,
    });

    // A missing group renders as an empty cell rather than "UNDEFINED".
    expect(md).toContain("| dark |  | A | A | A | A | A | A |");
    expect(md).not.toContain("UNDEFINED");
  });
});
