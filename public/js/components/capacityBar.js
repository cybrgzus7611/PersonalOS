/** The capacity bar: planned against available, coloured by the server's load state. */
import { el } from "../dom.js";
import { formatMinutes } from "../lib/dates.js";
import { capacityPercent, capacitySummary, loadChipClass, loadWord } from "../lib/load.js";

/**
 * @param {{
 *   planned: number,
 *   available: number,
 *   unestimated?: number,
 *   load: string,
 *   label?: string,
 * }} input
 */
export function capacityBar(input) {
  const unestimated = input.unestimated ?? 0;
  const summary = capacitySummary(input.planned, input.available, unestimated);
  return el("div", { class: "capacity" }, [
    el("div", { class: "capacity__head" }, [
      el("span", { class: "capacity__value num", text: formatMinutes(input.planned) }),
      el("span", { class: "capacity__unit", text: `of ${formatMinutes(input.available)} planned` }),
      el("span", { class: `chip ${loadChipClass(input.load)}`, text: loadWord(input.load) }),
    ]),
    el("progress", {
      class: "capacity__bar",
      value: capacityPercent(input.planned, input.available),
      max: 100,
      dataset: { load: input.load },
      "aria-label": `${input.label ?? "Planned capacity"}: ${summary}`,
    }),
    el("span", { class: "capacity__unit", text: summary }),
  ]);
}
