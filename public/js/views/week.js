/**
 * Week view (section 5.3): the swimlane. One row per workstream, seven day columns, a backlog
 * tray, three outcome slots, drag and drop, inline add, keyboard moves and week navigation.
 */
import { api } from "../api.js";
import { append, el } from "../dom.js";
import { outcomesStrip } from "../components/outcomes.js";
import { daySettingsForm } from "../components/daySettings.js";
import { askDuplicate, openTaskById, openTaskEditor } from "../components/taskEditor.js";
import { laneFor, taskCard } from "../components/taskCard.js";
import { acceptDrop } from "../dnd.js";
import {
  addDays,
  dayParts,
  formatDayWithWeekday,
  formatMinutes,
  formatTime,
  weekLabel,
  weekRange,
  weekdayName,
} from "../lib/dates.js";
import {
  capacityPercent,
  loadChipClass,
  loadWord,
  targetLoad,
  targetSummary,
} from "../lib/load.js";
import { runOp } from "../op.js";
import { templateMinutes } from "../store.js";
import { showError } from "../toast.js";
import { unavailable } from "./placeholder.js";

/** @type {boolean} */
let backlogCollapsed = false;

/** @param {any} ctx */
export async function renderWeek(ctx) {
  const week = ctx.route.week ?? ctx.today?.week;
  if (!week) return unavailable(ctx, "This week", new Error("No week to show"));

  let data;
  try {
    data = await api.getWeek(week);
  } catch (error) {
    return unavailable(ctx, "This week", error);
  }
  return build(ctx, data);
}

/**
 * @param {any} ctx
 * @param {Record<string, any>} data
 */
function build(ctx, data) {
  const viewCtx = { ...ctx, workstreams: () => data.workstreams };
  const actions = createActions(viewCtx, data);
  const days = data.days ?? [];
  const monday = days[0]?.day ?? null;
  const sunday = days[6]?.day ?? null;
  const sundayHasTasks = data.workstreams.some((lane) => (lane.cells?.[days[6]?.day] ?? []).length > 0);

  const grid = el("div", {
    class: `lanes lanes--week${sundayHasTasks ? " lanes--sunday-full" : ""}`,
  });

  grid.append(
    el("div", { class: "lane__head lane__head--corner" }, [
      el("span", { class: "label", text: "Workstream" }),
    ]),
  );
  for (const day of days) grid.append(dayHead(ctx, day, actions));

  for (const lane of data.workstreams) {
    grid.append(laneHead(lane));
    for (const day of days) grid.append(cells(ctx, data, lane, day, actions, grid));
  }

  grid.addEventListener("keydown", (event) => keyboard(event, grid, actions));

  return el("section", { class: "view view--week" }, [
    header(data, monday, sunday),
    outcomesStrip({
      week: data.week,
      outcomes: data.outcomes ?? [],
      projects: ctx.projects(),
      workstreams: data.workstreams,
      actions: { run: (work) => runOp(ctx, work), refreshProjects: ctx.refreshProjects },
    }),
    el("div", { class: "week" }, [
      el("div", { class: "week__scroll" }, [grid]),
      backlogPanel(ctx, data, actions),
    ]),
  ]);
}

/**
 * @param {Record<string, any>} data
 * @param {string | null} monday
 * @param {string | null} sunday
 */
function header(data, monday, sunday) {
  return el("header", { class: "page__head" }, [
    el("div", {}, [
      el("p", { class: "label", text: "Week" }),
      el("h1", { class: "page__title", text: weekLabel(data.week) }),
      el("p", {
        class: "page__meta",
        text: [
          monday && sunday ? weekRange(monday, sunday) : null,
          `${data.workstreams.length} workstreams`,
          `${data.backlog.length} in backlog`,
        ]
          .filter(Boolean)
          .join(" · "),
      }),
    ]),
    el("div", { class: "page__tools" }, [
      el("a", {
        class: "btn btn--sm",
        href: `#/week/${data.previous_week}`,
        text: "← Previous",
        "aria-label": `Previous week, ${weekLabel(data.previous_week)}`,
      }),
      el("a", {
        class: "btn btn--sm",
        href: "#/week",
        text: "This week",
        "aria-label": "This week",
      }),
      el("a", {
        class: "btn btn--sm",
        href: `#/week/${data.next_week}`,
        text: "Next →",
        "aria-label": `Next week, ${weekLabel(data.next_week)}`,
      }),
    ]),
  ]);
}

/**
 * @param {any} ctx
 * @param {Record<string, any>} day
 * @param {any} actions
 */
function dayHead(ctx, day, actions) {
  return el(
    "button",
    {
      class: day.day === ctx.today?.day ? "day-head is-today" : "day-head",
      type: "button",
      dataset: { load: day.load, day: day.day },
      "aria-label": `${formatDayWithWeekday(day.day)}: ${formatMinutes(day.planned_min)} planned of ${formatMinutes(day.available_min)}. Day settings`,
      onClick: () => openDaySettings(ctx, day, actions),
    },
    [
      el("span", { class: "day-head__name", text: weekdayName(day.weekday) }),
      el("span", { class: "day-head__date num", text: String(dayParts(day.day).date) }),
      el("span", {
        class: "day-head__load num",
        text: `${formatMinutes(day.planned_min)} / ${formatMinutes(day.available_min)}`,
      }),
      el("span", { class: `chip ${loadChipClass(day.load)}`, text: loadWord(day.load) }),
      day.committed_at
        ? el("span", { class: "day-head__load", text: `Committed ${formatTime(day.committed_at)}` })
        : null,
    ],
  );
}

/** @param {Record<string, any>} lane */
function laneHead(lane) {
  const load = targetLoad(lane.planned_min, lane.weekly_target_min);
  return el("div", { class: "lane__head", dataset: { lane: laneFor(lane.colour) } }, [
    el("span", { class: "lane__name" }, [
      lane.is_core
        ? el("span", {
            class: "lane__dot",
            "aria-label": "Core workstream",
            title: "Core workstream",
          })
        : null,
      lane.name,
    ]),
    el("span", { class: "lane__meter" }, [
      el("progress", {
        class: "meter",
        value: capacityPercent(lane.planned_min, lane.weekly_target_min),
        max: 100,
        dataset: { load },
        "aria-label": `${lane.name}: ${targetSummary(lane.planned_min, lane.weekly_target_min)} against the weekly target`,
      }),
      el("span", { class: "num", text: targetSummary(lane.planned_min, lane.weekly_target_min) }),
    ]),
  ]);
}

/**
 * @param {any} ctx
 * @param {Record<string, any>} data
 * @param {Record<string, any>} lane
 * @param {Record<string, any>} day
 * @param {any} actions
 * @param {HTMLElement} grid
 */
function cells(ctx, data, lane, day, actions, grid) {
  const tasks = lane.cells?.[day.day] ?? [];
  const node = el(
    "div",
    { class: "cell", dataset: { day: day.day, workstream: lane.id } },
    tasks.map((task) =>
      taskCard(task, {
        lane: laneFor(lane.colour),
        projectTitle: data.projects?.[task.project_id]?.title ?? null,
        actions,
        day: day.day,
        workstreamId: lane.id,
      }),
    ),
  );

  acceptDrop(node, (payload) => {
    const card = grid.querySelector(`.card[data-id="${payload.id}"]`);
    if (card) node.append(card);
    actions.moveTask(payload.id, { planned_day: day.day, workstream_id: lane.id });
  });

  node.addEventListener("dblclick", (event) => {
    if (event.target instanceof Element && event.target.closest(".card")) return;
    startAdd(node, lane, day.day, actions);
  });

  return node;
}

/**
 * @param {HTMLElement} node
 * @param {Record<string, any>} lane
 * @param {string} day
 * @param {any} actions
 */
function startAdd(node, lane, day, actions) {
  if (node.querySelector(".cell-add")) return;
  let finished = false;
  const input = el("input", {
    class: "input cell-add",
    placeholder: "Task title",
    "aria-label": `New task in ${lane.name} on ${formatDayWithWeekday(day)}`,
  });

  const close = () => {
    finished = true;
    input.remove();
  };

  const commit = async () => {
    if (finished) return;
    const title = input.value.trim();
    close();
    if (!title) return;
    await actions.createTask({ title, workstream_id: lane.id, planned_day: day });
  };

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commit();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  });
  input.addEventListener("blur", () => {
    commit();
  });

  append(node, input);
  input.focus();
}

/**
 * @param {any} ctx
 * @param {Record<string, any>} data
 * @param {any} actions
 */
function backlogPanel(ctx, data, actions) {
  const body = el(
    "div",
    { class: "panel__body backlog__body" },
    data.backlog.length
      ? data.backlog.map((task) =>
          taskCard(task, {
            lane: laneFor(
              data.workstreams.find((lane) => lane.id === task.workstream_id)?.colour ?? null,
            ),
            projectTitle: data.projects?.[task.project_id]?.title ?? null,
            actions,
            showStar: false,
          }),
        )
      : [el("p", { class: "muted", text: "No unscheduled open tasks." })],
  );

  acceptDrop(body, (payload) => {
    const card = body.querySelector(`.card[data-id="${payload.id}"]`);
    if (card) body.append(card);
    actions.moveTask(payload.id, { planned_day: null });
  }, "is-drop");

  const toggle = el("button", {
    class: "btn btn--quiet btn--sm",
    type: "button",
    text: backlogCollapsed ? "Show" : "Hide",
    "aria-expanded": backlogCollapsed ? "false" : "true",
    onClick: (event) => {
      backlogCollapsed = !backlogCollapsed;
      body.hidden = backlogCollapsed;
      event.currentTarget.textContent = backlogCollapsed ? "Show" : "Hide";
      event.currentTarget.setAttribute("aria-expanded", backlogCollapsed ? "false" : "true");
    },
  });
  body.hidden = backlogCollapsed;

  return el("aside", { class: "panel week__backlog", "aria-label": "Backlog" }, [
    el("div", { class: "panel__head" }, [
      el("h2", { class: "panel__title", text: "Backlog" }),
      el("span", { class: "panel__meta", text: `${data.backlog.length} open` }),
      toggle,
    ]),
    body,
    data.backlog_truncated
      ? el("div", { class: "panel__foot", text: "Showing the first 200 backlog tasks." })
      : null,
  ]);
}

/**
 * @param {any} ctx
 * @param {Record<string, any>} day
 * @param {any} actions
 */
function openDaySettings(ctx, day, actions) {
  const dialog = el("dialog", {
    class: "dialog",
    "aria-label": `Day settings for ${formatDayWithWeekday(day.day)}`,
  });
  const close = () => dialog.close();

  append(dialog, [
    el("div", { class: "dialog__head" }, [
      el("h2", { class: "dialog__title", text: formatDayWithWeekday(day.day) }),
      el("button", {
        class: "btn btn--icon btn--quiet",
        type: "button",
        "aria-label": "Close",
        text: "×",
        onClick: close,
      }),
    ]),
    el("div", { class: "dialog__body" }, [
      daySettingsForm({
        day: day.day,
        capacity: {
          available_min: day.available_min,
          day_type: day.day_type,
          source: day.source,
        },
        templateMinutes: templateMinutes(day.weekday),
        idPrefix: `week-${day.day}`,
        onApply: (input) => {
          close();
          actions.setDay(input);
        },
        onReset: () => {
          close();
          actions.resetDay(day);
        },
        onClose: close,
      }),
    ]),
  ]);

  const host = document.getElementById("dialog-host");
  host?.append(dialog);
  dialog.addEventListener("close", () => dialog.remove());
  dialog.showModal();
}

/**
 * Arrow keys move focus between cards, [ and ] move the focused card a day.
 * @param {KeyboardEvent} event
 * @param {HTMLElement} grid
 * @param {any} actions
 */
function keyboard(event, grid, actions) {
  const cards = [...grid.querySelectorAll(".card")];
  const index = cards.indexOf(document.activeElement);
  if (index === -1) return;

  if (event.key === "ArrowRight" || event.key === "ArrowDown") {
    event.preventDefault();
    cards[(index + 1) % cards.length]?.focus();
  } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
    event.preventDefault();
    cards[(index - 1 + cards.length) % cards.length]?.focus();
  } else if (event.key === "[" || event.key === "]") {
    event.preventDefault();
    const card = cards[index];
    if (card instanceof HTMLElement) actions.shiftDay(card.dataset.id, event.key === "[" ? -1 : 1);
  }
}

/**
 * @param {any} ctx
 * @param {Record<string, any>} data
 */
function createActions(ctx, data) {
  return {
    openTask: (task) => openTaskEditor(ctx, task),
    toggleDone: (task) =>
      runOp(ctx, () =>
        task.status === "done" ? api.task.reopen(task.id) : api.task.complete(task.id),
      ),
    togglePriority: (task) =>
      runOp(ctx, () => api.task.update({ id: task.id, is_priority: !task.is_priority })),
    moveTask: async (id, patch) => {
      const result = await runOp(ctx, () => api.task.update({ id, ...patch }), { quiet: true });
      if (!result.ok) {
        showError(result.error);
        ctx.refresh();
      }
    },
    shiftDay: (id, delta) => {
      const task = findTask(data, id);
      if (!task?.planned_day) return;
      runOp(ctx, () => api.task.update({ id, planned_day: addDays(task.planned_day, delta) }));
    },
    setDay: (input) => runOp(ctx, () => api.day.set(input)),
    resetDay: (day) =>
      runOp(ctx, () =>
        api.day.set({
          day: day.day,
          day_type: "work",
          available_min: templateMinutes(day.weekday),
        }),
      ),
    createTask: async (input) => {
      const result = await runOp(ctx, () => api.task.create(input), { quiet: true });
      if (result.ok) return;
      if (result.error?.code === "duplicate") {
        const answer = await askDuplicate(result.error);
        if (answer === "anyway") {
          await runOp(ctx, () => api.task.create({ ...input, allow_duplicate: true }));
        } else if (answer === "existing") {
          await openTaskById(ctx, result.error.details?.task_id);
        }
        return;
      }
      showError(result.error);
    },
  };
}

/**
 * @param {Record<string, any>} data
 * @param {string} id
 */
function findTask(data, id) {
  for (const lane of data.workstreams) {
    for (const day of Object.values(lane.cells ?? {})) {
      const found = /** @type {Array<Record<string, any>>} */ (day).find((task) => task.id === id);
      if (found) return found;
    }
  }
  return (data.backlog ?? []).find((task) => task.id === id) ?? null;
}
