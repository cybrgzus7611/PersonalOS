/**
 * The day settings control (section 5.2, also opened from a week day header): day type and
 * available minutes for one day only, plus "Reset to template".
 *
 * Reset re-sends the template's minutes with type work; the server then reports the day's
 * source as "template" again, so no event history is needed to clear the override.
 */
import { el } from "../dom.js";

const DAY_TYPES = [
  { value: "work", label: "Work day" },
  { value: "light", label: "Light day" },
  { value: "leave", label: "Leave" },
  { value: "sick", label: "Sick" },
];

/**
 * @param {{
 *   day: string,
 *   capacity: { available_min: number, day_type: string, source: string },
 *   templateMinutes: number,
 *   idPrefix: string,
 *   onApply: (input: { day: string, day_type: string, available_min: number }) => void,
 *   onReset: () => void,
 *   onClose: () => void,
 * }} input
 */
export function daySettingsForm(input) {
  const typeId = `${input.idPrefix}-type`;
  const minutesId = `${input.idPrefix}-minutes`;

  const type = el(
    "select",
    { class: "select", id: typeId, "aria-label": "Day type" },
    DAY_TYPES.map((entry) =>
      el("option", { value: entry.value, selected: entry.value === input.capacity.day_type, text: entry.label }),
    ),
  );
  const minutes = el("input", {
    class: "input",
    id: minutesId,
    type: "number",
    min: 0,
    max: 1440,
    step: 15,
    value: input.capacity.available_min,
    "aria-label": "Available minutes",
  });

  const isTemplate = input.capacity.source === "template" && input.capacity.day_type === "work";

  return el("form", { class: "day-settings", onSubmit: (event) => event.preventDefault() }, [
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: typeId, text: "Day type" }),
      type,
    ]),
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: minutesId, text: "Available minutes" }),
      minutes,
    ]),
    el("div", { class: "day-settings__actions" }, [
      el("button", {
        class: "btn btn--primary btn--sm",
        type: "button",
        text: "Apply",
        onClick: () =>
          input.onApply({
            day: input.day,
            day_type: type.value,
            available_min: Number(minutes.value),
          }),
      }),
      el("button", {
        class: "btn btn--sm",
        type: "button",
        text: "Reset to template",
        disabled: isTemplate,
        onClick: input.onReset,
      }),
      el("button", { class: "btn btn--quiet btn--sm", type: "button", text: "Close", onClick: input.onClose }),
      el("span", { class: "field__hint", text: `Template: ${input.templateMinutes} min` }),
    ]),
  ]);
}
