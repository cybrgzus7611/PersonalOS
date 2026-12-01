/**
 * Task cards (week swimlane) and task rows (today list).
 *
 * Workstream colours become the six lane tokens in the design system, so CSS keeps owning the
 * palette: `data-lane` sets `--lane-color`, and an unrecognised colour falls back to "other".
 */
import { el } from "../dom.js";
import { formatMinutes } from "../lib/dates.js";
import { postponeBadge } from "../lib/load.js";
import { makeDraggable } from "../dnd.js";

const LANES = {
  "#4f8cff": "blue",
  "#a26bff": "violet",
  "#2fbf71": "green",
  "#f2a33a": "amber",
  "#7c8aa5": "slate",
  "#9aa5b8": "other",
};

/** @param {string | null | undefined} colour */
export function laneFor(colour) {
  const key = String(colour ?? "").trim().toLowerCase();
  return LANES[key] ?? "other";
}

/** @param {number | null | undefined} estimate */
export function estimateLabel(estimate) {
  return estimate === null || estimate === undefined ? "30m?" : formatMinutes(estimate);
}

/**
 * @param {Record<string, any>} task
 * @param {{ label: string, pressed: boolean, onToggle: () => void }} options
 */
function star(task, options) {
  return el("button", {
    class: "card__star",
    type: "button",
    "aria-pressed": options.pressed ? "true" : "false",
    "aria-label": `${options.label}: ${task.title}`,
    title: options.label,
    text: options.pressed ? "★" : "☆",
    onClick: (event) => {
      event.stopPropagation();
      options.onToggle();
    },
  });
}

/**
 * @param {Record<string, any>} task
 * @param {{
 *   lane: string,
 *   projectTitle: string | null,
 *   actions: { openTask: (task: any) => void, toggleDone: (task: any) => void, togglePriority: (task: any) => void },
 *   day?: string,
 *   workstreamId?: string,
 *   draggable?: boolean,
 * }} options
 */
export function taskCard(task, options) {
  const done = task.status === "done";
  const badge = postponeBadge(task.postpone_count);

  const card = el(
    "article",
    {
      class: done ? "card is-done" : "card",
      dataset: { lane: options.lane, id: task.id, day: options.day, workstream: options.workstreamId },
      tabindex: "0",
      "aria-roledescription": "task",
      "aria-label": `${task.title}${done ? ", done" : ""}`,
      onClick: () => options.actions.openTask(task),
      onKeydown: (event) => {
        if (event.target !== card) return;
        if (event.key === " ") {
          event.preventDefault();
          options.actions.toggleDone(task);
        }
        if (event.key === "Enter") {
          event.preventDefault();
          options.actions.openTask(task);
        }
      },
    },
    [
      el("span", { class: "card__title", text: task.title }),
      el("span", { class: "card__meta" }, [
        done ? el("span", { class: "card__done", "aria-label": "Done", text: "✓" }) : null,
        el("span", { text: estimateLabel(task.estimate_min) }),
        options.projectTitle
          ? el("span", { class: "tag", dataset: { lane: options.lane }, text: options.projectTitle })
          : null,
        badge
          ? el("span", {
              class: "count",
              "aria-label": `Postponed ${task.postpone_count} times`,
              text: badge,
            })
          : null,
        task.is_deliverable
          ? el("span", { class: "card__flag", "aria-label": "Deliverable", title: "Deliverable", text: "◆" })
          : null,
        done || options.showStar === false
          ? null
          : star(task, {
              label: task.is_priority ? "Remove priority" : "Make priority",
              pressed: Boolean(task.is_priority),
              onToggle: () => options.actions.togglePriority(task),
            }),
      ]),
    ],
  );

  if (options.draggable !== false) makeDraggable(card, { id: task.id });
  return card;
}

/**
 * One line in the Today list: checkbox, title, then the same meta the cards carry.
 * @param {Record<string, any>} task
 * @param {{
 *   lane: string,
 *   projectTitle: string | null,
 *   actions: { openTask: (task: any) => void, toggleDone: (task: any) => void, togglePriority: (task: any) => void },
 * }} options
 */
export function taskRow(task, options) {
  const done = task.status === "done";
  const badge = postponeBadge(task.postpone_count);
  return el("li", { class: done ? "task-row is-done" : "task-row", dataset: { lane: options.lane } }, [
    el("input", {
      class: "task-row__check",
      type: "checkbox",
      checked: done,
      "aria-label": done ? `Reopen ${task.title}` : `Complete ${task.title}`,
      onChange: () => options.actions.toggleDone(task),
    }),
    el("button", {
      class: "task-row__title",
      type: "button",
      text: task.title,
      onClick: () => options.actions.openTask(task),
    }),
    el("span", { class: "task-row__meta" }, [
      el("span", { class: "num", text: estimateLabel(task.estimate_min) }),
      options.projectTitle
        ? el("span", { class: "tag", dataset: { lane: options.lane }, text: options.projectTitle })
        : null,
      badge ? el("span", { class: "count", text: badge }) : null,
      task.is_deliverable
        ? el("span", { class: "card__flag", "aria-label": "Deliverable", title: "Deliverable", text: "◆" })
        : null,
      done
        ? null
        : star(task, {
            label: task.is_priority ? "Remove priority" : "Make priority",
            pressed: Boolean(task.is_priority),
            onToggle: () => options.actions.togglePriority(task),
          }),
    ]),
  ]);
}
