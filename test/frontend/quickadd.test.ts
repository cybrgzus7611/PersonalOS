import { describe, expect, it } from "vitest";
import {
  canCreate,
  chipsForDraft,
  draftFromParse,
  draftToInput,
  draftWarnings,
  removeChip,
} from "../../public/js/lib/quickadd.js";

const workstream = { id: "01WORKSTREAM0000000000000A", name: "Production and creative practice" };

const parsed = {
  input: {
    title: "SOP template",
    workstream_id: workstream.id,
    estimate_min: 45,
    planned_day: "2026-12-01",
    is_priority: true,
    is_deliverable: true,
    source: "quick_add",
  },
  workstream,
  warnings: [],
};

describe("quick-add draft", () => {
  it("turns a parse result into an editable draft", () => {
    expect(draftFromParse(parsed)).toEqual({
      title: "SOP template",
      workstream_id: workstream.id,
      project_id: null,
      estimate_min: 45,
      planned_day: "2026-12-01",
      is_priority: true,
      is_deliverable: true,
    });
  });

  it("copes with a parse result that matched nothing", () => {
    expect(draftFromParse({ input: { title: "Meeting: Q4 review" }, workstream: null })).toEqual({
      title: "Meeting: Q4 review",
      workstream_id: null,
      project_id: null,
      estimate_min: null,
      planned_day: null,
      is_priority: false,
      is_deliverable: false,
    });
    expect(draftFromParse({}).title).toBe("");
  });

  it("shows one chip per parsed field, in reading order", () => {
    const chips = chipsForDraft(draftFromParse(parsed), parsed);
    expect(chips.map((chip) => chip.key)).toEqual([
      "workstream",
      "estimate",
      "day",
      "priority",
      "deliverable",
    ]);
    expect(chips.map((chip) => chip.label)).toEqual([
      "Production and creative practice",
      "45m",
      "Tue 1 Dec",
      "Priority",
      "Deliverable",
    ]);
  });

  it("puts a removed chip's word back into the title and clears the field", () => {
    const draft = draftFromParse(parsed);

    const noEstimate = removeChip(draft, parsed, "estimate");
    expect(noEstimate.estimate_min).toBeNull();
    expect(noEstimate.title).toBe("SOP template 45m");
    // The original draft is untouched.
    expect(draft.estimate_min).toBe(45);

    const noDay = removeChip(draft, parsed, "day");
    expect(noDay.planned_day).toBeNull();
    expect(noDay.title).toBe("SOP template 2026-12-01");

    const noPriority = removeChip(draft, parsed, "priority");
    expect(noPriority.is_priority).toBe(false);
    expect(noPriority.title).toBe("SOP template !");

    const noWorkstream = removeChip(draft, parsed, "workstream");
    expect(noWorkstream.workstream_id).toBeNull();
    expect(noWorkstream.title).toBe("SOP template Production and creative practice");
  });

  it("ignores an unknown chip key", () => {
    const draft = draftFromParse(parsed);
    expect(removeChip(draft, parsed, "nope")).toEqual(draft);
  });

  it("sends only filled fields, with the quick-add source marker", () => {
    expect(draftToInput(draftFromParse(parsed))).toEqual({
      title: "SOP template",
      source: "quick_add",
      workstream_id: workstream.id,
      estimate_min: 45,
      planned_day: "2026-12-01",
      is_priority: true,
      is_deliverable: true,
    });

    expect(
      draftToInput({
        title: "  Bare task  ",
        workstream_id: workstream.id,
        project_id: null,
        estimate_min: null,
        planned_day: null,
        is_priority: false,
        is_deliverable: false,
      }),
    ).toEqual({ title: "Bare task", source: "quick_add", workstream_id: workstream.id });
  });

  it("needs a title and a workstream before it can create", () => {
    const draft = draftFromParse(parsed);
    expect(canCreate(draft)).toBe(true);
    expect(canCreate({ ...draft, title: "   " })).toBe(false);
    expect(canCreate({ ...draft, workstream_id: null })).toBe(false);
  });

  it("adds the local workstream warning once", () => {
    const draft = { ...draftFromParse(parsed), workstream_id: null };
    expect(draftWarnings(draft, [])).toEqual([
      "Choose a workstream before creating the task.",
    ]);
    expect(draftWarnings(draft, ["No workstream matched"])).toEqual(["No workstream matched"]);
    expect(draftWarnings(draftFromParse(parsed), ["No estimate"])).toEqual(["No estimate"]);
  });
});
