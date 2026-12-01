/**
 * Settings panel (section 5.4): time zone, planning days and the seven-day capacity template.
 * Every field maps to one op; unchanged fields send nothing.
 */
import { api } from "../api.js";
import { el } from "../dom.js";
import { weekdayLong } from "../lib/dates.js";
import { showError, showMessage, showSaved } from "../toast.js";

/**
 * @param {{
 *   settings: Record<string, any> | null,
 *   capacity: Array<Record<string, any>>,
 *   refresh: () => void,
 *   refreshSettings: () => Promise<void>,
 * }} ctx
 */
export function openSettings(ctx) {
  const settings = ctx.settings ?? {};
  const planning = Array.isArray(settings.planning_days) ? [...settings.planning_days] : [0, 1, 2, 3, 4, 5];
  const template = (ctx.capacity ?? []).map((row) => ({ ...row }));

  const timezoneId = "settings-timezone";
  const timezone = el("input", {
    class: "input",
    id: timezoneId,
    value: settings.timezone ?? "",
    placeholder: "Europe/London",
    autocomplete: "off",
    "aria-label": "Time zone",
  });

  const dayInputs = [0, 1, 2, 3, 4, 5, 6].map((weekday) => {
    const input = el("input", {
      type: "checkbox",
      checked: planning.includes(weekday),
      "aria-label": weekdayLong(weekday),
      dataset: { weekday },
    });
    return { weekday, input };
  });

  const rows = template.map((row) => {
    const minutes = el("input", {
      class: "input settings__minutes",
      type: "number",
      min: 0,
      max: 1440,
      step: 15,
      value: row.available_min,
      "aria-label": `${weekdayLong(row.weekday)} available minutes`,
    });
    const start = el("input", {
      class: "input settings__time",
      type: "time",
      value: row.start_time ?? "09:00",
      "aria-label": `${weekdayLong(row.weekday)} start time`,
    });
    const end = el("input", {
      class: "input settings__time",
      type: "time",
      value: row.end_time ?? "17:00",
      "aria-label": `${weekdayLong(row.weekday)} end time`,
    });
    return { row, minutes, start, end };
  });

  const dialog = el("dialog", { class: "dialog dialog--settings", "aria-label": "Settings" }, [
    el("div", { class: "dialog__head" }, [
      el("h2", { class: "dialog__title", text: "Settings" }),
      el("button", {
        class: "btn btn--icon btn--quiet",
        type: "button",
        "aria-label": "Close",
        text: "×",
        onClick: () => dialog.close(),
      }),
    ]),
    el("div", { class: "dialog__body settings" }, [
      el("div", { class: "settings__grid" }, [
        el("div", { class: "field" }, [
          el("label", { class: "field__label", for: timezoneId, text: "Time zone" }),
          timezone,
          el("span", { class: "field__hint", text: "IANA zone name; the server validates it." }),
        ]),
        el("div", { class: "field" }, [
          el("span", { class: "field__label", text: "Planning days" }),
          el(
            "div",
            { class: "settings__days" },
            dayInputs.map((entry) =>
              el("label", { class: "checkbox" }, [entry.input, ` ${weekdayLong(entry.weekday).slice(0, 3)}`]),
            ),
          ),
        ]),
      ]),
      el("h3", { class: "label settings__heading", text: "Weekly capacity template" }),
      el("table", { class: "table table--compact settings__capacity" }, [
        el("thead", {}, [
          el("tr", {}, [
            el("th", { scope: "col", text: "Day" }),
            el("th", { scope: "col", class: "table__num", text: "Minutes" }),
            el("th", { scope: "col", text: "Start" }),
            el("th", { scope: "col", text: "End" }),
          ]),
        ]),
        el(
          "tbody",
          {},
          rows.map((entry) =>
            el("tr", {}, [
              el("td", { text: weekdayLong(entry.row.weekday) }),
              el("td", { class: "table__num" }, [entry.minutes]),
              el("td", {}, [entry.start]),
              el("td", {}, [entry.end]),
            ]),
          ),
        ),
      ]),
    ]),
    el("div", { class: "dialog__foot" }, [
      el("button", {
        class: "btn btn--quiet",
        type: "button",
        text: "Cancel",
        onClick: () => dialog.close(),
      }),
      el("button", {
        class: "btn btn--primary",
        type: "button",
        text: "Save",
        onClick: () => save(),
      }),
    ]),
  ]);

  async function save() {
    const nextTimezone = timezone.value.trim();
    const nextDays = dayInputs.filter((entry) => entry.input.checked).map((entry) => entry.weekday);
    /** @type {Array<() => Promise<any>>} */
    const jobs = [];

    if (nextTimezone && nextTimezone !== settings.timezone) {
      jobs.push(() => api.setting.set("timezone", nextTimezone));
    }
    const daysChanged =
      nextDays.length !== planning.length || nextDays.some((weekday) => !planning.includes(weekday));
    if (daysChanged) jobs.push(() => api.setting.set("planning_days", nextDays));

    for (const entry of rows) {
      const available = Number(entry.minutes.value);
      if (!Number.isFinite(available) || available < 0 || available > 1440) {
        entry.minutes.setAttribute("aria-invalid", "true");
        entry.minutes.focus();
        return;
      }
      const start = entry.start.value;
      const end = entry.end.value;
      if (
        available !== entry.row.available_min ||
        start !== entry.row.start_time ||
        end !== entry.row.end_time
      ) {
        jobs.push(() =>
          api.capacity.set({
            weekday: entry.row.weekday,
            available_min: available,
            start_time: start,
            end_time: end,
          }),
        );
      }
    }

    if (jobs.length === 0) {
      showMessage("No change");
      dialog.close();
      return;
    }

    /** @type {string[]} */
    const eventIds = [];
    try {
      for (const job of jobs) {
        const result = await job();
        eventIds.push(...(result?.eventIds ?? []));
      }
    } catch (error) {
      showError(error);
      return;
    }

    dialog.close();
    showSaved(eventIds, ctx.refresh);
    await ctx.refreshSettings();
    ctx.refresh();
  }

  const host = document.getElementById("dialog-host");
  host?.append(dialog);
  dialog.addEventListener("close", () => dialog.remove());
  dialog.showModal();
  timezone.focus();
}
