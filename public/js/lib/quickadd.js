/**
 * Quick-add draft logic (section 4.5).
 *
 * The parse endpoint returns an op input plus warnings. The UI shows each parsed field as a
 * removable chip; removing a chip clears that field and puts a readable token back into the
 * title, so the word is not lost and the user can edit it. Nothing here calls the server.
 */
import { formatDayWithWeekday, formatMinutes } from "./dates.js";

/**
 * @typedef {{
 *   title: string,
 *   workstream_id: string | null,
 *   project_id: string | null,
 *   estimate_min: number | null,
 *   planned_day: string | null,
 *   is_priority: boolean,
 *   is_deliverable: boolean,
 * }} QuickAddDraft
 */

/**
 * @param {{ input?: Record<string, unknown>, workstream?: { id: string, name: string } | null }} parsed
 * @returns {QuickAddDraft}
 */
export function draftFromParse(parsed) {
  const input = parsed.input ?? {};
  return {
    title: typeof input.title === "string" ? input.title : "",
    workstream_id: typeof input.workstream_id === "string" ? input.workstream_id : null,
    project_id: null,
    estimate_min: typeof input.estimate_min === "number" ? input.estimate_min : null,
    planned_day: typeof input.planned_day === "string" ? input.planned_day : null,
    is_priority: input.is_priority === true,
    is_deliverable: input.is_deliverable === true,
  };
}

/**
 * One chip per parsed field, in reading order.
 * `field` is the draft key the chip clears; `token` is the word that returns to the title.
 * @param {QuickAddDraft} draft
 * @param {{ workstream?: { id: string, name: string } | null }} parsed
 */
export function chipsForDraft(draft, parsed) {
  /** @type {{ key: string, field: string, label: string, token: string }[]} */
  const chips = [];
  if (draft.workstream_id) {
    const name = parsed.workstream?.name ?? "Workstream";
    chips.push({ key: "workstream", field: "workstream_id", label: name, token: name });
  }
  if (draft.estimate_min !== null) {
    chips.push({
      key: "estimate",
      field: "estimate_min",
      label: formatMinutes(draft.estimate_min),
      token: `${draft.estimate_min}m`,
    });
  }
  if (draft.planned_day) {
    chips.push({
      key: "day",
      field: "planned_day",
      label: formatDayWithWeekday(draft.planned_day),
      token: draft.planned_day,
    });
  }
  if (draft.is_priority) {
    chips.push({ key: "priority", field: "is_priority", label: "Priority", token: "!" });
  }
  if (draft.is_deliverable) {
    chips.push({ key: "deliverable", field: "is_deliverable", label: "Deliverable", token: "*" });
  }
  return chips;
}

/**
 * Clear one field and append its token to the title.
 * @param {QuickAddDraft} draft
 * @param {{ workstream?: { id: string, name: string } | null }} parsed
 * @param {string} key chip key from chipsForDraft
 * @returns {QuickAddDraft}
 */
export function removeChip(draft, parsed, key) {
  const chip = chipsForDraft(draft, parsed).find((entry) => entry.key === key);
  if (!chip) return { ...draft };
  const next = { ...draft, [chip.field]: chip.field === "is_priority" || chip.field === "is_deliverable" ? false : null };
  const title = `${next.title} ${chip.token}`.trim().replace(/\s+/g, " ");
  return { ...next, title };
}

/**
 * The op input for task.create: drop empty values, keep the source marker.
 * @param {QuickAddDraft} draft
 */
export function draftToInput(draft) {
  /** @type {Record<string, unknown>} */
  const input = { title: draft.title.trim(), source: "quick_add" };
  if (draft.workstream_id) input.workstream_id = draft.workstream_id;
  if (draft.project_id) input.project_id = draft.project_id;
  if (draft.estimate_min !== null) input.estimate_min = draft.estimate_min;
  if (draft.planned_day) input.planned_day = draft.planned_day;
  if (draft.is_priority) input.is_priority = true;
  if (draft.is_deliverable) input.is_deliverable = true;
  return input;
}

/**
 * Whether the confirm row can send: a title is required, and the server needs a workstream.
 * @param {QuickAddDraft} draft
 */
export function canCreate(draft) {
  return draft.title.trim().length > 0 && Boolean(draft.workstream_id);
}

/**
 * Server warnings plus a local one for the fields the confirm row still needs.
 * @param {QuickAddDraft} draft
 * @param {string[]} [warnings]
 */
export function draftWarnings(draft, warnings = []) {
  const list = [...warnings];
  if (!draft.workstream_id && !list.some((entry) => entry.toLowerCase().includes("workstream"))) {
    list.push("Choose a workstream before creating the task.");
  }
  return list;
}
