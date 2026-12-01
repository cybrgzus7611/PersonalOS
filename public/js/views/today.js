/**
 * Today view (section 5.2): priorities and plan state, the M3 timeline placeholder, today's
 * tasks by workstream with capacity and day settings, and commit/uncommit in the footer.
 */
import { api } from "../api.js";
import { append, clear, el } from "../dom.js";
import { capacityBar } from "../components/capacityBar.js";
import { daySettingsForm } from "../components/daySettings.js";
import { openTaskEditor } from "../components/taskEditor.js";
import { laneFor, taskRow } from "../components/taskCard.js";
import { formatLongDay, formatMinutes, formatTime, weekLabel } from "../lib/dates.js";
import { runOp } from "../op.js";
import { templateMinutes } from "../store.js";
import { emptyPanel, unavailable } from "./placeholder.js";

/** @param {any} ctx */
export async function renderToday(ctx) {
  let day;
  try {
    day = await api.getDay(ctx.today.day);
  } catch (error) {
    return unavailable(ctx, "Today", error);
  }
  return build(ctx, day);
}

/**
 * @param {any} ctx
 * @param {Record<string, any>} day
 */
function build(ctx, day) {
  const viewCtx = {
    ...ctx,
    workstreams: () => (day.tasks_by_workstream ?? []).map((group) => group.workstream),
  };
  const actions = createActions(viewCtx, day);
  const committed = Boolean(day.committed_at);
  const priorities = day.priorities ?? [];

  return el("section", { class: "view view--today" }, [
    el("header", { class: "page__head" }, [
      el("div", {}, [
        el("p", { class: "label", text: "Today" }),
        el("h1", { class: "page__title", text: formatLongDay(day.day) }),
        el("p", {
          class: "page__meta",
          text: [
            weekLabel(day.week),
            `${day.capacity.day_type} day`,
            day.capacity.source === "override" ? "override" : "template",
            day.is_planning_day ? "planning day" : "not a planning day",
          ].join(" · "),
        }),
      ]),
      el("div", { class: "page__tools" }, [
        el("span", {
          class: `chip ${committed ? "chip--accent" : "chip--muted"}`,
          text: committed ? `Committed ${formatTime(day.committed_at)}` : "Draft",
        }),
      ]),
    ]),
    prioritiesPanel(ctx, day, priorities, actions),
    el("div", { class: "page-grid" }, [timelinePanel(), tasksPanel(viewCtx, day, actions)]),
  ]);
}

/**
 * @param {any} ctx
 * @param {Record<string, any>} day
 * @param {Array<Record<string, any>>} priorities
 * @param {any} actions
 */
function prioritiesPanel(ctx, day, priorities, actions) {
  const foot = day.committed_at
    ? [
        el("span", { class: "muted", text: `Committed at ${formatTime(day.committed_at)}` }),
        el("button", {
          class: "btn btn--quiet btn--sm",
          type: "button",
          text: "Uncommit",
          onClick: () => actions.uncommit(),
        }),
      ]
    : [
        el("span", { class: "muted", text: "Commit locks today's priorities and records the plan." }),
        el("button", {
          class: "btn btn--primary btn--sm",
          type: "button",
          text: "Commit plan",
          disabled: priorities.length === 0,
          onClick: () => actions.commit(),
        }),
      ];

  return el("section", { class: "panel panel--priorities" }, [
    el("div", { class: "panel__head" }, [
      el("h2", { class: "panel__title", text: "Priorities" }),
      el("span", { class: "panel__meta", text: `${priorities.length} of 3` }),
    ]),
    el("div", { class: "panel__body" }, [
      priorities.length
        ? el(
            "ul",
            { class: "task-list" },
            priorities.map((task) =>
              taskRow(task, { lane: laneFor(laneOf(day, task)), projectTitle: projectTitle(ctx, task), actions }),
            ),
          )
        : emptyPanel({
            title: "No priorities set",
            hint: "Star a task below. The server allows at most three priorities a day.",
          }),
    ]),
    el("div", { class: "panel__foot panel__foot--actions" }, foot),
  ]);
}

/** @param {any} ctx */
function timelinePanel() {
  return el("section", { class: "panel panel--timeline" }, [
    el("div", { class: "panel__head" }, [
      el("h2", { class: "panel__title", text: "Time-block timeline" }),
      el("span", { class: "panel__meta", text: "M3" }),
    ]),
    el("div", { class: "panel__body" }, [
      emptyPanel({
        title: "Arrives in M3",
        hint: "Time blocks, start and stop, and the accountability check live here. Today's plan works without them.",
      }),
    ]),
  ]);
}

/**
 * @param {any} ctx
 * @param {Record<string, any>} day
 * @param {any} actions
 */
function tasksPanel(ctx, day, actions) {
  const groups = (day.tasks_by_workstream ?? []).filter((group) => (group.tasks ?? []).length > 0);
  const settingsHost = el("div", { class: "today__day-settings" });
  settingsHost.hidden = true;

  function renderSettings() {
    clear(settingsHost);
    append(
      settingsHost,
      daySettingsForm({
        day: day.day,
        capacity: day.capacity,
        templateMinutes: templateMinutes(day.weekday),
        idPrefix: `day-${day.day}`,
        onApply: (input) => actions.setDay(input),
        onReset: () => actions.resetDay(),
        onClose: () => {
          settingsHost.hidden = true;
        },
      }),
    );
  }

  return el("section", { class: "panel" }, [
    el("div", { class: "panel__head" }, [
      el("h2", { class: "panel__title", text: "Tasks today" }),
      el("span", { class: "panel__meta", text: `${formatMinutes(day.planned_min)} planned` }),
    ]),
    el("div", { class: "panel__body today__capacity" }, [
      capacityBar({
        planned: day.planned_min,
        available: day.capacity.available_min,
        unestimated: day.unestimated_count,
        load: day.load,
      }),
      el("button", {
        class: "btn btn--sm",
        type: "button",
        text: "Day settings",
        "aria-expanded": "false",
        onClick: (event) => {
          const open = settingsHost.hidden;
          settingsHost.hidden = !open;
          event.currentTarget.setAttribute("aria-expanded", open ? "true" : "false");
          if (open) {
            renderSettings();
            settingsHost.querySelector("select")?.focus();
          }
        },
      }),
      settingsHost,
    ]),
    el("div", { class: "panel__body today__groups" }, [
      groups.length
        ? groups.map((group) => taskGroup(ctx, group, actions))
        : emptyPanel({
            title: "Nothing planned for today",
            hint: "Plan the week, drop a task onto today, or use quick add in the top bar.",
          }),
    ]),
  ]);
}

/**
 * @param {any} ctx
 * @param {{ workstream: Record<string, any>, planned_min: number, tasks: Array<Record<string, any>> }} group
 * @param {any} actions
 */
function taskGroup(ctx, group, actions) {
  const lane = laneFor(group.workstream.colour);
  return el("section", { class: "task-group", dataset: { lane } }, [
    el("div", { class: "task-group__head" }, [
      el("h3", { class: "task-group__name", text: group.workstream.name }),
      el("span", { class: "task-group__meta num", text: formatMinutes(group.planned_min) }),
    ]),
    el("ul", { class: "task-list" }, [
      ...group.tasks.map((task) =>
        taskRow(task, { lane, projectTitle: projectTitle(ctx, task), actions }),
      ),
    ]),
  ]);
}

/** @param {Record<string, any>} day @param {Record<string, any>} task */
function laneOf(day, task) {
  const group = (day.tasks_by_workstream ?? []).find(
    (entry) => entry.workstream?.id === task.workstream_id,
  );
  return group?.workstream?.colour ?? null;
}

/** @param {any} ctx @param {Record<string, any>} task */
function projectTitle(ctx, task) {
  return ctx.project(task.project_id)?.title ?? null;
}

/** @param {any} ctx @param {Record<string, any>} day */
function createActions(ctx, day) {
  return {
    openTask: (task) => openTaskEditor(ctx, task),
    toggleDone: (task) =>
      runOp(ctx, () =>
        task.status === "done" ? api.task.reopen(task.id) : api.task.complete(task.id),
      ),
    togglePriority: (task) =>
      runOp(ctx, () => api.task.update({ id: task.id, is_priority: !task.is_priority })),
    setDay: (input) => runOp(ctx, () => api.day.set(input)),
    resetDay: () =>
      runOp(ctx, () =>
        api.day.set({
          day: day.day,
          day_type: "work",
          available_min: templateMinutes(day.weekday),
        }),
      ),
    commit: () => runOp(ctx, () => api.day.commit(day.day)),
    uncommit: () => runOp(ctx, () => api.day.uncommit(day.day)),
  };
}
