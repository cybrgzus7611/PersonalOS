/** DOM builders for the six playground screens. No fetch, no storage, no inline styles. */

import { el, svg } from "./dom.js";
import { futureSample } from "./future-sample.js";

export const SCREENS = [
  { id: "today", label: "Daily command centre", short: "Today" },
  { id: "week", label: "Weekly project swimlane", short: "Week" },
  { id: "projects", label: "Project register", short: "Projects" },
  { id: "blocks", label: "Time-block accountability", short: "Blocks" },
  { id: "progress", label: "Progress and performance", short: "Progress" },
  { id: "shell", label: "Navigation and settings", short: "Shell" },
];

const WEEKDAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEKDAYS_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const LOAD_WORDS = { ok: "On track", high: "High", over: "Over", off: "Off" };

const LANE_BY_COLOUR = {
  "#4f8cff": "blue",
  "#a26bff": "violet",
  "#2fbf71": "green",
  "#f2a33a": "amber",
  "#7c8aa5": "slate",
};

const STATUS_WORDS = {
  completed: "Completed",
  partial: "Partial",
  diverted: "Diverted",
  interrupted: "Interrupted",
  rescheduled: "Rescheduled",
  skipped: "Skipped",
  missed: "Missed",
  planned: "Planned",
  active: "Active",
  submitted: "Submitted",
};

const SUBMIT_STATUSES = [
  { id: "completed", label: "Completed", hint: "Did the planned work" },
  { id: "partial", label: "Partial", hint: "Worked on it, not finished" },
  { id: "diverted", label: "Diverted", hint: "Chose to switch; asks to what" },
  { id: "interrupted", label: "Interrupted", hint: "External cause; asks the kind" },
  { id: "rescheduled", label: "Rescheduled", hint: "Moved before starting" },
  { id: "skipped", label: "Skipped", hint: "Chose not to do it" },
];

// Formatting ---------------------------------------------------------------

export function weekdayIndex(day) {
  const [year, month, date] = day.split("-").map(Number);
  return (new Date(Date.UTC(year, month - 1, date)).getUTCDay() + 6) % 7;
}

export function formatDay(day, long = false) {
  if (!day) return "—";
  const [, month, date] = day.split("-").map(Number);
  const weekday = long ? WEEKDAYS_LONG[weekdayIndex(day)] : WEEKDAYS_SHORT[weekdayIndex(day)];
  return `${weekday} ${date} ${long ? MONTHS[month - 1] : MONTHS[month - 1].slice(0, 3)}`;
}

export function formatRange(days) {
  if (!days || days.length === 0) return "";
  const first = days[0].day;
  const last = days[days.length - 1].day;
  const [, firstMonth, firstDate] = first.split("-").map(Number);
  const [, lastMonth, lastDate] = last.split("-").map(Number);
  const firstLabel = `${firstDate} ${MONTHS[firstMonth - 1]}`;
  const lastLabel = firstMonth === lastMonth ? String(lastDate) : `${lastDate} ${MONTHS[lastMonth - 1]}`;
  return `${firstLabel} – ${lastLabel}`;
}

export function minutesLabel(minutes) {
  if (minutes === null || minutes === undefined) return "—";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

export function percent(value) {
  if (value === null || value === undefined) return "—";
  return `${Math.round(value * 100)}%`;
}

export function timeFromIso(iso) {
  if (!iso || typeof iso !== "string" || iso.length < 16) return "—";
  return iso.slice(11, 16);
}

export function dayFromIso(iso) {
  if (!iso || typeof iso !== "string" || iso.length < 10) return null;
  return iso.slice(0, 10);
}

export function daysBetween(fromDay, toDay) {
  if (!fromDay || !toDay) return null;
  const [ay, am, ad] = fromDay.split("-").map(Number);
  const [by, bm, bd] = toDay.split("-").map(Number);
  const a = Date.UTC(ay, am - 1, ad);
  const b = Date.UTC(by, bm - 1, bd);
  return Math.round((b - a) / 86400000);
}

function relativeDay(day, today) {
  if (!day) return "—";
  if (!today) return formatDay(day);
  const delta = daysBetween(today, day);
  if (delta === 0) return "Today";
  if (delta === 1) return "Tomorrow";
  if (delta === -1) return "Yesterday";
  if (delta < 0) return `${Math.abs(delta)} days ago`;
  return `in ${delta} days`;
}

function laneClass(colour) {
  return `lane-${LANE_BY_COLOUR[String(colour).toLowerCase()] ?? "other"}`;
}

function loadWord(load) {
  return LOAD_WORDS[load] ?? load;
}

function titleCase(value) {
  return String(value).replace(/(^|[_\s-])([a-z])/g, (_, lead, letter) => `${lead === "_" || lead === "-" ? " " : lead}${letter.toUpperCase()}`);
}

function statusWord(status) {
  return STATUS_WORDS[status] ?? (status ? titleCase(status) : "Open");
}

function projectTitle(projectsById, id) {
  if (!id) return null;
  return projectsById.get(id)?.title ?? null;
}

function workstreamName(workstreamsById, id) {
  return workstreamsById.get(id)?.name ?? "Workstream";
}

// Small components ---------------------------------------------------------

function laneDot(colour) {
  return el("i", { class: `lane-dot ${laneClass(colour)}`, "aria-hidden": "true" });
}

function chip(text, extraClass) {
  return el("span", { class: `chip ${extraClass ?? ""}`, text });
}

function loadChip(load) {
  return el("span", { class: `load-chip load-${load}`, title: `Load: ${loadWord(load)}` }, [
    el("i", { class: "load-dot", "aria-hidden": "true" }),
    loadWord(load),
  ]);
}

function badge(text, extraClass) {
  return el("span", { class: `badge ${extraClass ?? ""}`, text });
}

function progressBar(value, max, load) {
  return el("progress", {
    class: `bar load-${load ?? "ok"}`,
    max: Math.max(1, Number(max) || 0),
    value: Math.max(0, Number(value) || 0),
    "aria-label": `${value} of ${max} minutes`,
  });
}

function taskRow(task, ctx, options = {}) {
  const projectsById = ctx.lookup.projects;
  const workstreamsById = ctx.lookup.workstreams;
  const project = projectTitle(projectsById, task.project_id);
  const lane = workstreamsById.get(task.workstream_id);
  const meta = [];

  if (project) meta.push(el("span", { class: "tag tag-project", text: project }));
  if (options.showLane && lane) {
    meta.push(el("span", { class: `tag tag-lane ${laneClass(lane.colour)}` }, [laneDot(lane.colour), lane.name]));
  }
  if (task.due_day) meta.push(el("span", { class: "tag", text: `due ${formatDay(task.due_day)}` }));

  return el(
    "li",
    {
      class: `task ${task.status === "done" ? "is-done" : ""} ${task.is_priority ? "is-priority" : ""}`,
      dataset: { status: task.status },
    },
    [
      el("input", {
        type: "checkbox",
        checked: task.status === "done",
        disabled: true,
        "aria-label": `${task.title}: ${task.status === "done" ? "done" : "not done"}`,
      }),
      el("div", { class: "task-main" }, [
        el("span", { class: "task-title", text: task.title }),
        meta.length ? el("span", { class: "task-meta" }, meta) : null,
      ]),
      el("span", { class: "task-est", text: task.estimate_min ? minutesLabel(task.estimate_min) : "—" }),
      task.is_priority ? el("span", { class: "task-star", text: "★", title: "Priority" }) : null,
      task.postpone_count >= 2
        ? el("span", {
            class: "badge badge-postpone",
            text: `↻${task.postpone_count}`,
            title: `Postponed ${task.postpone_count} times`,
          })
        : null,
    ],
  );
}

function weekCard(task, ctx) {
  const project = projectTitle(ctx.lookup.projects, task.project_id);
  const lane = ctx.lookup.workstreams.get(task.workstream_id);
  return el(
    "article",
    {
      class: `card ${laneClass(lane?.colour)} ${task.status === "done" ? "is-done" : ""}`,
      dataset: { status: task.status, lane: LANE_BY_COLOUR[String(lane?.colour).toLowerCase()] ?? "other" },
      title: task.title,
    },
    [
      el("div", { class: "card-top" }, [
        task.status === "done" ? el("span", { class: "card-tick", text: "✓", title: "Done" }) : null,
        el("span", { class: "card-title", text: task.title }),
        task.is_priority ? el("span", { class: "card-star", text: "★", title: "Priority" }) : null,
      ]),
      el("div", { class: "card-meta" }, [
        el("span", { text: task.estimate_min ? minutesLabel(task.estimate_min) : "—" }),
        project ? el("span", { class: "card-project", text: project }) : null,
        task.postpone_count >= 2 ? el("span", { class: "badge badge-postpone", text: `↻${task.postpone_count}` }) : null,
      ]),
    ],
  );
}

function emptyState(text) {
  return el("div", { class: "empty" }, [el("p", { text })]);
}

function panel(title, extra, children, extraClass) {
  return el("section", { class: `panel ${extraClass ?? ""}` }, [
    el("div", { class: "panel-head" }, [el("h2", { text: title }), extra ?? null]),
    ...(Array.isArray(children) ? children : [children]),
  ]);
}

function screenHead(eyebrow, title, subtitle, tools, badges) {
  return el("header", { class: "screen-head" }, [
    el("div", { class: "screen-title" }, [
      el("p", { class: "eyebrow", text: eyebrow }),
      el("h1", { text: title }),
      subtitle ? el("p", { class: "screen-sub", text: subtitle }) : null,
    ]),
    el("div", { class: "screen-tools" }, [
      ...(badges ?? []),
      ...(tools ?? []),
    ]),
  ]);
}

function illustrativeBadge() {
  return el("span", { class: "badge badge-illustrative", text: futureSample.label });
}

function metricCard(label, value, detail, parts) {
  return el("article", { class: "metric-card" }, [
    el("p", { class: "metric-label", text: label }),
    el("p", { class: "metric-value", text: value }),
    detail ? el("p", { class: "metric-detail", text: detail }) : null,
    parts ?? null,
  ]);
}

function legendItem(label, seriesClass) {
  return el("span", { class: "legend-item" }, [
    el("i", { class: `legend-swatch ${seriesClass}`, "aria-hidden": "true" }),
    label,
  ]);
}

function weekChart(days) {
  const width = 640;
  const height = 196;
  const padX = 16;
  const plotTop = 12;
  const plotBottom = 150;
  const span = Math.max(1, days.length - 1);
  const x = (index) => padX + (index * (width - padX * 2)) / span;
  const y = (value) =>
    plotBottom - Math.max(0, Math.min(1, Number(value) || 0)) * (plotBottom - plotTop);
  const series = [
    { key: "execution", cls: "chart-1" },
    { key: "adherence", cls: "chart-2" },
    { key: "focus", cls: "chart-3" },
  ];
  return svg(
    "svg",
    {
      viewBox: `0 0 ${width} ${height}`,
      class: "week-chart",
      role: "img",
      "aria-label": "Execution, adherence and focus per day, followed by focused minutes",
    },
    [
      ...[0, 0.5, 1].map((value) =>
        svg("line", { x1: padX, x2: width - padX, y1: y(value), y2: y(value), class: "chart-grid-line" }),
      ),
      ...series.map((entry) =>
        svg("polyline", {
          points: days.map((day, index) => `${x(index).toFixed(1)},${y(day[entry.key]).toFixed(1)}`).join(" "),
          class: `spark-line ${entry.cls}`,
        }),
      ),
      ...series.flatMap((entry) =>
        days.map((day, index) =>
          svg("circle", {
            cx: x(index).toFixed(1),
            cy: y(day[entry.key]).toFixed(1),
            r: "3",
            class: `chart-dot ${entry.cls}`,
          }),
        ),
      ),
      ...days.flatMap((day, index) => [
        svg("text", { x: x(index).toFixed(1), y: "168", class: "chart-day-name", "text-anchor": "middle" }, WEEKDAYS_SHORT[day.weekday].toUpperCase()),
        svg("text", { x: x(index).toFixed(1), y: "186", class: "chart-day-min", "text-anchor": "middle" }, `${day.focused_min}m`),
      ]),
    ],
  );
}

// Screens ------------------------------------------------------------------

export function renderScreen(id, ctx) {
  switch (id) {
    case "today":
      return renderToday(ctx);
    case "week":
      return renderWeek(ctx);
    case "projects":
      return renderProjects(ctx);
    case "blocks":
      return renderBlocks(ctx);
    case "progress":
      return renderProgress(ctx);
    case "shell":
      return renderShell(ctx);
    default:
      return renderToday(ctx);
  }
}

function renderToday(ctx) {
  const { day, week, today } = ctx.data;
  const tools = [];

  if (week) {
    tools.push(
      el("div", { class: "day-switch", role: "group", "aria-label": "Day" }, week.days.map((entry) =>
        el("button", {
          type: "button",
          class: `day-pill ${entry.day === ctx.state.day ? "is-active" : ""}`,
          "aria-pressed": entry.day === ctx.state.day ? "true" : "false",
          title: `${formatDay(entry.day, true)} · ${minutesLabel(entry.planned_min)} planned`,
          onClick: () => ctx.actions.openDay(entry.day),
        }, [
          el("span", { class: "day-pill-name", text: WEEKDAYS_SHORT[entry.weekday] }),
          el("span", { class: "day-pill-date", text: entry.day.slice(8, 10) }),
        ]),
      )),
    );
  }

  const section = el("section", { class: "screen screen-today" });

  if (!day) {
    section.append(
      screenHead("Daily command centre", "Today", "Waiting for the day view…", tools),
      ctx.data.dayError ? errorPanel("The day view is unavailable", ctx.data.dayError) : loadingPanel("Loading the day…"),
    );
    return section;
  }

  section.append(
    screenHead(
      "Daily command centre",
      formatDay(day.day, true),
      `${day.week} · ${minutesLabel(day.planned_min)} of ${minutesLabel(day.capacity.available_min)} planned · ${day.capacity.day_type} day`,
      tools,
      [
        day.committed_at
          ? chip(`Committed ${timeFromIso(day.committed_at)}`, "chip-committed")
          : chip("Draft plan", "chip-draft"),
        loadChip(day.load),
      ],
    ),
  );

  const priorities = panel(
    "Priorities",
    el("span", { class: "panel-note", text: `${day.priorities.length} of 3` }),
    [
      el("ul", { class: "prio-list" }, [
        ...day.priorities.map((task) =>
          el("li", { class: `prio ${task.status === "done" ? "is-done" : ""}` }, [
            el("input", {
              type: "checkbox",
              checked: task.status === "done",
              disabled: true,
              "aria-label": `${task.title}: ${task.status === "done" ? "done" : "not done"}`,
            }),
            el("span", { class: "prio-title", text: task.title }),
            el("span", { class: "prio-est", text: task.estimate_min ? minutesLabel(task.estimate_min) : "—" }),
          ]),
        ),
        ...Array.from({ length: Math.max(0, 3 - day.priorities.length) }, () =>
          el("li", { class: "prio prio-empty" }, [
            el("span", { class: "prio-title", text: "Open priority slot" }),
            el("span", { class: "prio-est", text: "—" }),
          ]),
        ),
      ]),
    ],
    "p-priorities",
  );

  const capacity = panel(
    "Capacity",
    loadChip(day.load),
    [
      el("p", { class: "capacity-figure" }, [
        el("strong", { text: String(day.planned_min) }),
        el("span", { text: ` / ${day.capacity.available_min} min` }),
      ]),
      progressBar(day.planned_min, day.capacity.available_min, day.load),
      el("dl", { class: "fact-list" }, [
        el("div", {}, [el("dt", { text: "Remaining" }), el("dd", { text: minutesLabel(day.remaining_min) })]),
        el("div", {}, [el("dt", { text: "Unestimated" }), el("dd", { text: `${day.unestimated_count} (+30m each)` })]),
        el("div", {}, [el("dt", { text: "Source" }), el("dd", { text: day.capacity.source })]),
        el("div", {}, [el("dt", { text: "Configured" }), el("dd", { text: minutesLabel(day.capacity.configured_min) })]),
      ]),
    ],
    "p-capacity",
  );

  const groups = day.tasks_by_workstream.filter((group) => group.tasks.length > 0);
  const tasks = panel(
    "Tasks by workstream",
    el("span", { class: "panel-note", text: "Read-only preview" }),
    groups.length
      ? groups.map((group) =>
          el("div", { class: "task-group" }, [
            el("div", { class: "task-group-head" }, [
              el("span", { class: "group-name" }, [laneDot(group.workstream.colour), group.workstream.name]),
              el("span", { class: "group-min", text: minutesLabel(group.planned_min) }),
            ]),
            el("ul", { class: "task-list" }, group.tasks.map((task) => taskRow(task, ctx, { showLane: false }))),
          ]),
        )
      : [emptyState("No tasks planned for this day. The sample week's Monday has a full plan.")],
    "p-tasks",
  );

  const timeline = panel(
    "Time-block timeline",
    badge("M3", "badge-soft"),
    el("div", { class: "placeholder-timeline" }, [
      el("p", { class: "placeholder-title", text: "The day timeline arrives with time blocks in M3." }),
      el("p", { class: "placeholder-copy", text: "Screen 4 previews the active block, the submit sheet and its statuses." }),
      el("div", { class: "placeholder-rows" }, [
        el("span", { class: "placeholder-row is-done" }),
        el("span", { class: "placeholder-row is-active" }),
        el("span", { class: "placeholder-row" }),
      ]),
    ]),
    "p-timeline",
  );

  const committed = Boolean(day.committed_at);
  section.append(
    el("div", { class: "today-grid" }, [priorities, capacity, tasks, timeline]),
    el("footer", { class: "screen-foot" }, [
      el("div", { class: "foot-state" }, [
        el("strong", { text: committed ? `Plan committed at ${timeFromIso(day.committed_at)}` : "Plan is still a draft" }),
        el("span", { text: committed ? "Uncommit is refused once a block is submitted (M3)." : "Commit freezes the plan snapshot for metrics." }),
      ]),
      el("div", { class: "foot-actions" }, [
        el("span", { class: "panel-note", text: "Read-only preview" }),
        el("button", { type: "button", class: "btn btn-primary", disabled: true, text: committed ? "Uncommit" : "Commit plan" }),
      ]),
    ]),
  );

  return section;
}

function renderWeek(ctx) {
  const { week, today } = ctx.data;
  const section = el("section", { class: "screen screen-week" });

  if (!week) {
    section.append(
      screenHead("Weekly project swimlane", "Week", "Waiting for the week view…", []),
      ctx.data.weekError ? errorPanel("The week view is unavailable", ctx.data.weekError) : loadingPanel("Loading the week…"),
    );
    return section;
  }

  const tools = [
    el("div", { class: "week-nav", role: "group", "aria-label": "Week" }, [
      el("button", {
        type: "button",
        class: "btn btn-quiet",
        text: "‹",
        "aria-label": `Previous week ${week.previous_week}`,
        onClick: () => ctx.actions.goWeek(week.previous_week),
      }),
      el("button", { type: "button", class: "btn btn-quiet", text: "This week", onClick: () => ctx.actions.goToday() }),
      el("button", {
        type: "button",
        class: "btn btn-quiet",
        text: "›",
        "aria-label": `Next week ${week.next_week}`,
        onClick: () => ctx.actions.goWeek(week.next_week),
      }),
    ]),
  ];

  section.append(
    screenHead(
      "Weekly project swimlane",
      `Week ${week.week.slice(-2)}`,
      `${formatRange(week.days)} · ${week.workstreams.length} workstreams · ${week.backlog.length} in backlog`,
      tools,
      [chip(week.week, "chip-soft")],
    ),
  );

  const outcomes = [];
  for (let position = 1; position <= 3; position += 1) {
    const outcome = week.outcomes.find((entry) => entry.position === position);
    outcomes.push(
      el("article", { class: `outcome ${outcome ? "" : "is-empty"}` }, [
        el("span", { class: "outcome-position", text: `0${position}` }),
        el("div", { class: "outcome-main" }, [
          el("p", { class: "outcome-title", text: outcome ? outcome.title : "Open weekly outcome" }),
          outcome
            ? el("span", { class: "outcome-meta" }, [
                chip(outcome.status, `status-${outcome.status}`),
                outcome.project_id ? el("span", { class: "tag", text: projectTitle(ctx.lookup.projects, outcome.project_id) ?? "Project" }) : null,
              ])
            : el("p", { class: "outcome-meta muted", text: "Three outcomes per week" }),
        ]),
      ]),
    );
  }
  section.append(el("div", { class: "outcomes" }, outcomes));

  const sunday = week.days[6];
  const sundayEmpty = week.workstreams.every((lane) => (lane.cells[sunday.day] ?? []).length === 0);
  const grid = el("div", { class: `week-grid ${sundayEmpty ? "is-sunday-empty" : ""}` }, [
    el("div", { class: "lane-head corner" }, [el("span", { text: "Workstream" }), el("span", { class: "corner-note", text: "planned / target" })]),
    ...week.days.map((entry) =>
      el("button", {
        type: "button",
        class: `day-head ${entry.day === ctx.state.day ? "is-current" : ""} ${entry.load === "off" ? "is-off" : ""}`,
        dataset: { load: entry.load },
        onClick: () => ctx.actions.openDay(entry.day),
        title: `${formatDay(entry.day, true)} · ${minutesLabel(entry.planned_min)} of ${minutesLabel(entry.available_min)}`,
      }, [
        el("span", { class: "day-head-name", text: WEEKDAYS_SHORT[entry.weekday] }),
        el("span", { class: "day-head-date", text: entry.day.slice(8, 10) }),
        el("span", { class: "day-head-load" }, [loadChip(entry.load)]),
        el("span", { class: "day-head-min", text: `${entry.planned_min} / ${entry.available_min}` }),
        entry.committed_at ? el("span", { class: "day-head-committed", text: "Committed" }) : null,
      ]),
    ),
    ...week.workstreams.flatMap((lane) => {
      const hasTarget = lane.weekly_target_min > 0;
      const ratio = hasTarget ? lane.planned_min / lane.weekly_target_min : 0;
      return [
        el("div", { class: "lane-label" }, [
          el("div", { class: "lane-name" }, [laneDot(lane.colour), el("span", { text: lane.name })]),
          el("div", { class: "lane-target" }, [
            el("span", { text: hasTarget ? `${lane.planned_min} / ${lane.weekly_target_min} min` : `${lane.planned_min} min` }),
            lane.is_core ? el("span", { class: "core-dot", title: "Core workstream", text: "core" }) : null,
          ]),
          el("div", { class: "lane-bar" }, [
            hasTarget
              ? progressBar(lane.planned_min, lane.weekly_target_min, ratio > 1 ? "over" : ratio > 0.9 ? "high" : "ok")
              : el("span", { class: "lane-track", title: "No weekly target", "aria-hidden": "true" }),
          ]),
        ]),
        ...week.days.map((entry) =>
          el("div", { class: `lane-cell ${entry.day === sunday.day && sundayEmpty ? "is-sunday" : ""}`, dataset: { load: entry.load } },
            (lane.cells[entry.day] ?? []).map((task) => weekCard(task, ctx)),
          ),
        ),
      ];
    }),
  ]);

  const backlog = panel(
    "Backlog",
    el("span", { class: "panel-note", text: `${week.backlog.length} open` }),
    week.backlog.length
      ? el("ul", { class: "backlog-list" }, week.backlog.map((task) =>
          el("li", { class: "backlog-item" }, [
            laneDot(ctx.lookup.workstreams.get(task.workstream_id)?.colour),
            el("div", { class: "backlog-main" }, [
              el("span", { class: "backlog-title", text: task.title }),
              el("span", { class: "backlog-meta" }, [
                el("span", { text: task.estimate_min ? minutesLabel(task.estimate_min) : "—" }),
                task.due_day ? el("span", { text: `due ${formatDay(task.due_day)}` }) : null,
                el("span", { text: statusWord(task.status) }),
              ]),
            ]),
          ]),
        ))
      : [emptyState("Backlog is clear.")],
    "backlog-panel",
  );
  if (week.backlog_truncated) backlog.append(el("p", { class: "panel-note", text: "Showing the first 200 backlog tasks." }));

  section.append(el("div", { class: "week-layout" }, [el("div", { class: "week-scroll" }, [grid]), backlog]));
  return section;
}

function renderProjects(ctx) {
  const { projects, tasks, today, tasksTruncated } = ctx.data;
  const section = el("section", { class: "screen screen-projects" });

  if (!projects) {
    section.append(
      screenHead("Project register", "Projects", "Waiting for projects…", []),
      ctx.data.projectsError ? errorPanel("Projects are unavailable", ctx.data.projectsError) : loadingPanel("Loading projects…"),
    );
    return section;
  }

  const openByProject = new Map();
  for (const task of tasks ?? []) {
    if (!task.project_id) continue;
    if (!["todo", "in_progress", "backlog"].includes(task.status)) continue;
    openByProject.set(task.project_id, (openByProject.get(task.project_id) ?? 0) + 1);
  }

  const rows = projects
    .map((project) => {
      const lastDay = dayFromIso(project.last_activity_at);
      const staleDays = lastDay && today?.day ? daysBetween(lastDay, today.day) : null;
      return { project, lastDay, staleDays, open: openByProject.get(project.id) ?? 0 };
    })
    .sort((a, b) => {
      if (a.project.priority !== b.project.priority) return a.project.priority - b.project.priority;
      const aTime = a.project.last_activity_at ?? "";
      const bTime = b.project.last_activity_at ?? "";
      return bTime.localeCompare(aTime);
    });

  section.append(
    screenHead(
      "Project register",
      "Projects",
      `${projects.length} active · sorted by priority, then last activity`,
      [],
      [chip(tasksTruncated ? "Task counts partial" : "Task counts complete", tasksTruncated ? "chip-warn" : "chip-soft")],
    ),
  );

  if (rows.length === 0) {
    section.append(panel("Register", null, emptyState("No projects yet. Run npm run sample:local to load the sample week.")));
    return section;
  }

  const table = el("table", { class: "register" }, [
    el("thead", {}, [
      el("tr", {}, [
        el("th", { text: "Project" }),
        el("th", { text: "Workstream" }),
        el("th", { text: "Status" }),
        el("th", { text: "Priority" }),
        el("th", { text: "Due" }),
        el("th", { text: "Last activity" }),
        el("th", { class: "num", text: "Open" }),
        el("th", { text: "Health" }),
      ]),
    ]),
    el("tbody", {}, rows.map(({ project, staleDays, open }) => {
      const stale = project.status === "active" && (staleDays === null || staleDays > 14);
      const lane = ctx.lookup.workstreams.get(project.workstream_id);
      return el("tr", { class: stale ? "is-stale" : "" }, [
        el("td", {}, [
          el("div", { class: "project-cell" }, [
            el("span", { class: "project-title", text: project.title }),
            el("span", { class: "project-slug", text: project.slug }),
          ]),
        ]),
        el("td", {}, [el("span", { class: "cell-lane" }, [laneDot(lane?.colour), lane?.name ?? "—"])]),
        el("td", {}, [chip(project.status, `status-${project.status}`)]),
        el("td", {}, [el("span", { class: "priority-pips", title: `Priority ${project.priority}` }, [
          ...Array.from({ length: 5 }, (_, index) => el("i", { class: index < 6 - project.priority ? "is-on" : "" })),
          el("span", { class: "priority-word", text: `P${project.priority}` }),
        ])]),
        el("td", { class: "num", text: project.due_day ? formatDay(project.due_day) : "—" }),
        el("td", {}, [
          el("span", { text: project.last_activity_at ? relativeDay(dayFromIso(project.last_activity_at), today?.day) : "Never" }),
          project.last_activity_at ? el("span", { class: "cell-sub", text: timeFromIso(project.last_activity_at) }) : null,
        ]),
        el("td", { class: "num" }, [
          el("span", { text: String(open) }),
          tasksTruncated ? el("span", { class: "cell-sub", text: "partial" }) : null,
        ]),
        el("td", {}, [
          stale
            ? chip("Stale", "chip-warn")
            : chip(project.status === "active" ? "Active" : titleCase(project.status), "chip-soft"),
          staleDays !== null && staleDays > 14 ? el("span", { class: "cell-sub", text: `${staleDays} days quiet` }) : null,
        ]),
      ]);
    })),
  ]);

  section.append(panel("Register", el("span", { class: "panel-note", text: "Stale = active and no activity for 14 days" }), el("div", { class: "table-wrap" }, table)));
  return section;
}

function renderBlocks(ctx) {
  const sample = futureSample;
  const day = sample.daily;
  const active = sample.blocks.find((block) => block.state === "active");
  const section = el("section", { class: "screen screen-blocks" });

  section.append(
    screenHead(
      "Time-block accountability",
      formatDay(sample.day, true),
      `${sample.blocks.length} committed blocks · ${minutesLabel(day.planned_min)} planned · ${minutesLabel(day.focused_min)} focused`,
      [],
      [illustrativeBadge()],
    ),
  );

  const rows = [];
  sample.blocks.forEach((block, index) => {
    const next = sample.blocks[index + 1];
    rows.push(
      el("article", { class: `block-row state-${block.state} ${block.status ? `status-${block.status}` : ""}` }, [
        el("div", { class: "block-time" }, [
          el("strong", { text: block.sched_start }),
          el("span", { text: block.sched_end }),
        ]),
        el("span", { class: `block-bar ${laneClass(block.colour)}`, "aria-hidden": "true" }),
        el("div", { class: "block-main" }, [
          el("div", { class: "block-title-row" }, [
            el("span", { class: "block-title", text: block.title }),
            block.status ? chip(statusWord(block.status), `status-${block.status}`) : chip(statusWord(block.state), `state-${block.state}`),
          ]),
          el("div", { class: "block-meta" }, [
            el("span", { text: block.workstream }),
            block.project ? el("span", { text: block.project }) : null,
            el("span", { text: minutesLabel(block.planned_min) }),
            block.focused_min ? el("span", { text: `${block.focused_min}m focused` }) : null,
          ]),
          block.note ? el("p", { class: "block-note", text: block.note }) : null,
        ]),
        el("div", { class: "block-side" }, [
          block.state === "submitted" ? el("span", { class: "block-tick", text: "✓", title: "Submitted" }) : null,
        ]),
      ]),
    );
    if (next && block.sched_end < next.sched_start) {
      rows.push(
        el("div", { class: "timeline-gap" }, [
          el("span", { class: "gap-time", text: `${block.sched_end}–${next.sched_start}` }),
          el("span", { class: "gap-line" }),
          el("span", { class: "gap-label", text: "Free" }),
        ]),
      );
    }
  });

  const timeline = panel(
    "Day timeline",
    el("span", { class: "panel-note", text: "Scheduled order · free gaps dashed" }),
    el("div", { class: "timeline" }, rows),
    "blocks-timeline",
  );

  const activePanel = active
    ? el("article", { class: "active-block" }, [
        el("div", { class: "active-head" }, [
          el("span", { class: "badge badge-live", text: "Active block" }),
          el("span", { class: "panel-note", text: "18 min elapsed" }),
        ]),
        el("h3", { text: active.title }),
        el("p", { class: "active-meta", text: `${active.workstream} · ${minutesLabel(active.planned_min)} planned · ${active.sched_start}–${active.sched_end}` }),
        el("div", { class: "active-actions" }, [
          el("button", { type: "button", class: "btn btn-quiet", disabled: true, text: "Start" }),
          el("button", { type: "button", class: "btn btn-primary", disabled: true, text: "Submit block" }),
        ]),
      ])
    : null;

  const statusGrid = el("div", { class: "status-grid" }, SUBMIT_STATUSES.map((status) =>
    el("button", {
      type: "button",
      class: `status-choice ${status.id === "completed" ? "is-selected" : ""}`,
      disabled: true,
    }, [
      el("span", { class: "status-choice-label", text: status.label }),
      el("span", { class: "status-choice-hint", text: status.hint }),
    ]),
  ));

  const sheet = panel(
    "Submit block",
    chip("3 clicks · under 15s", "chip-soft"),
    [
      el("p", { class: "sheet-title", text: active?.title ?? "Weekly admin sweep" }),
      statusGrid,
      el("div", { class: "sheet-fields" }, [
        el("label", { class: "field" }, [
          el("span", { class: "field-label", text: "Focused minutes" }),
          el("input", { type: "number", value: "30", disabled: true, "aria-label": "Focused minutes" }),
        ]),
        el("label", { class: "field" }, [
          el("span", { class: "field-label", text: "One-line note" }),
          el("input", { type: "text", placeholder: "Optional note", disabled: true, "aria-label": "One-line note" }),
        ]),
      ]),
      el("label", { class: "check-row" }, [
        el("input", { type: "checkbox", checked: true, disabled: true }),
        el("span", { text: "Task finished" }),
      ]),
      el("div", { class: "sheet-detail" }, [
        el("span", { class: "field-label", text: "Diverted asks “to what?”" }),
        el("div", { class: "chip-row" }, [
          chip("Client delivery", "chip-soft"),
          chip("Production", "chip-soft"),
          chip("Admin", "chip-soft"),
        ]),
        el("span", { class: "field-label", text: "Interrupted asks the kind" }),
        el("div", { class: "chip-row" }, [
          chip("Client", "chip-soft"),
          chip("Urgent", "chip-soft"),
          chip("Technical", "chip-soft"),
          chip("Personal", "chip-soft"),
          chip("Other", "chip-soft"),
        ]),
      ]),
      el("div", { class: "sheet-foot" }, [
        el("span", { class: "panel-note", text: "Missed at day close is set by the system, not chosen here." }),
        el("button", { type: "button", class: "btn btn-primary", disabled: true, text: "Submit" }),
      ]),
    ],
    "submit-sheet",
  );

  section.append(
    el("div", { class: "blocks-layout" }, [
      el("div", { class: "blocks-left" }, [timeline, activePanel]),
      sheet,
    ]),
    el("div", { class: "metric-strip" }, [
      chip(`Execution ${percent(day.execution)}`, "chip-metric"),
      chip(`Adherence ${percent(day.adherence)}`, "chip-metric"),
      chip(`Focus ${percent(day.focus)}`, "chip-metric"),
      chip(`${day.focused_min} focused minutes`, "chip-metric"),
    ]),
  );

  return section;
}

function renderProgress(ctx) {
  const week = futureSample.week;
  const day = futureSample.daily;
  const section = el("section", { class: "screen screen-progress" });

  section.append(
    screenHead(
      "Progress and performance",
      `Week ${week.week.slice(-2)}`,
      `${week.committed_blocks} committed blocks · ${minutesLabel(week.focused_min)} focused · ${week.output} of ${week.output_target} outputs`,
      [],
      [illustrativeBadge()],
    ),
  );

  const weights = week.weights;
  const compositeParts = el("p", { class: "formula" }, [
    el("span", { text: `${weights.execution} × ${percent(week.execution)}` }),
    el("span", { text: `+ ${weights.adherence} × ${percent(week.adherence)}` }),
    el("span", { text: `+ ${weights.focus} × ${percent(week.focus)}` }),
  ]);

  section.append(
    el("div", { class: "kpi-grid" }, [
      metricCard("Execution", percent(week.execution), `${week.tasks_done} done + ${week.tasks_partial} partial of ${week.tasks_total} committed tasks`),
      metricCard("Adherence", percent(week.adherence), `${week.completed + week.partial} blocks on plan · ${week.interrupted_excused} excused`),
      metricCard("Focus", percent(week.focus), `${minutesLabel(week.focused_min)} focused of ${minutesLabel(week.planned_min)} planned`),
      el("article", { class: "metric-card metric-composite" }, [
        el("p", { class: "metric-label", text: "Weekly composite" }),
        el("p", { class: "metric-value", text: percent(week.composite) }),
        compositeParts,
        el("p", { class: "metric-detail", text: `Reward: ${week.committed_blocks >= week.min_committed_blocks ? week.reward : "none — fewer than 10 committed blocks"}` }),
      ]),
    ]),
  );

  const output = panel(
    "Weekly output",
    el("span", { class: "panel-note", text: "Deliverable tasks done" }),
    [
      el("p", { class: "output-figure" }, [
        el("strong", { text: String(week.output) }),
        el("span", { text: ` / ${week.output_target}` }),
      ]),
      progressBar(week.output, week.output_target, week.output >= week.output_target ? "ok" : "high"),
      el("ul", { class: "output-list" }, week.outputs.map((name) =>
        el("li", {}, [el("span", { class: "output-tick", text: "✓" }), el("span", { text: name })]),
      )),
    ],
    "output-panel",
  );

  const maxFocused = Math.max(...week.workstreams.map((row) => row.focused_min), 1);
  const workstreams = panel(
    "Focused minutes by workstream",
    el("span", { class: "panel-note", text: "Against weekly target" }),
    el("div", { class: "ws-list" }, week.workstreams.map((row) => {
      const ratio = row.target_min > 0 ? row.focused_min / row.target_min : null;
      const under = row.core && ratio !== null && ratio < 0.7;
      return el("div", { class: `ws-row ${under ? "is-under" : ""}` }, [
        el("div", { class: "ws-head" }, [
          el("span", { class: "ws-name" }, [laneDot(row.colour), row.name, row.core ? el("span", { class: "core-dot", text: "core" }) : null]),
          el("span", { class: "ws-value", text: row.target_min > 0 ? `${row.focused_min} / ${row.target_min} min` : `${row.focused_min} min` }),
        ]),
        progressBar(row.focused_min, row.target_min > 0 ? row.target_min : maxFocused, under ? "high" : "ok"),
        el("div", { class: "ws-foot" }, [
          el("span", { text: `planned ${row.planned_min}m` }),
          ratio === null ? el("span", { text: "no target · bar is relative" }) : el("span", { text: `${percent(ratio)} of target` }),
          under ? el("span", { class: "ws-flag", text: "Under 70%" }) : null,
        ]),
      ]);
    })),
    "ws-panel",
  );

  const daily = panel(
    "Daily series",
    el("span", { class: "panel-note", text: "Rates 0–100% · minutes below" }),
    [
      el("div", { class: "chart-legend" }, [
        legendItem("Execution", "chart-1"),
        legendItem("Adherence", "chart-2"),
        legendItem("Focus", "chart-3"),
      ]),
      weekChart(week.days),
    ],
    "daily-panel",
  );

  const reportRows = [
    ["Scheduled blocks (committed)", week.committed_blocks],
    ["Completed as planned", week.completed],
    ["Partially completed", week.partial],
    ["Diverted", week.diverted],
    ["Interrupted (excused)", week.interrupted_excused],
    ["Interrupted (not excused)", week.interrupted_other],
    ["Rescheduled", week.rescheduled],
    ["Skipped or missed", week.skipped + week.missed],
    ["Actual focused time", minutesLabel(week.focused_min)],
    ["Outputs", `${week.output} / ${week.output_target}`],
  ];
  const report = panel(
    "Weekly report",
    el("span", { class: "panel-note", text: "Every row a count from the database" }),
    el("div", { class: "table-wrap" }, el("table", { class: "report-table" }, [
      el("tbody", {}, reportRows.map(([label, value]) =>
        el("tr", {}, [el("th", { text: label }), el("td", { class: "num", text: String(value) })]),
      )),
    ])),
    "report-panel",
  );

  section.append(el("div", { class: "metrics-grid" }, [output, daily, workstreams, report]));

  section.append(
    el("div", { class: "metric-strip" }, [
      chip(`Today: ${percent(day.execution)} execution`, "chip-metric"),
      chip(`Today: ${percent(day.focus)} focus`, "chip-metric"),
      chip(`${day.focused_min} focused minutes today`, "chip-metric"),
    ]),
  );

  return section;
}

function renderShell(ctx) {
  const { today, settings, capacity, health } = ctx.data;
  const section = el("section", { class: "screen screen-shell" });

  section.append(
    screenHead(
      "Navigation and settings",
      "Shell and preferences",
      "Top bar, view switcher, quick-add, settings panel and the 7-day capacity template",
      [],
      [chip("Read-only preview", "chip-soft")],
    ),
  );

  const dateLabel = today ? `${formatDay(today.day, true)} · ${today.week}` : "Today · week";
  const appbar = el("div", { class: "appbar" }, [
    el("div", { class: "appbar-brand" }, [
      el("span", { class: "brand-mark", text: "OS" }),
      el("div", { class: "brand-text" }, [
        el("strong", { text: "Personal OS" }),
        el("span", { text: dateLabel }),
      ]),
    ]),
    el("div", { class: "appbar-now" }, [
      el("span", { class: "eyebrow", text: "Next" }),
      el("strong", { text: "Time blocks arrive in M3" }),
    ]),
    el("label", { class: "quickadd" }, [
      el("span", { class: "sr-only", text: "Quick add" }),
      el("input", {
        type: "text",
        placeholder: "prod: SOP template 45m tue !",
        disabled: true,
        "aria-label": "Quick add, disabled in the playground",
      }),
    ]),
    el("nav", { class: "view-switch", "aria-label": "Views" }, ["Today", "Week", "Projects", "Review"].map((name, index) =>
      el("button", { type: "button", class: index === 0 ? "is-active" : "", disabled: true, text: name }),
    )),
    el("span", { class: `conn ${health?.ok ? "is-on" : ""}` }, [el("i", { "aria-hidden": "true" }), health?.ok ? "API connected" : "API unknown"]),
  ]);

  section.append(appbar);

  section.append(
    el("div", { class: "quickadd-hint" }, [
      el("span", { class: "field-label", text: "Quick-add syntax" }),
      chip("prod: workstream", "chip-soft"),
      chip("45m estimate", "chip-soft"),
      chip("tue day", "chip-soft"),
      chip("! priority", "chip-soft"),
      chip("* deliverable", "chip-soft"),
      el("span", { class: "panel-note", text: "Interactive in the app; disabled here because the playground never writes." }),
    ]),
  );

  const timezone = settings?.timezone ?? "UTC";
  const planningDays = settings?.planning_days ?? [0, 1, 2, 3, 4, 5];
  const weights = settings?.["score.weights"] ?? { execution: 0.4, adherence: 0.3, focus: 0.3 };
  const tiers = settings?.["reward.tiers"] ?? [];

  const settingsPanel = panel(
    "Settings",
    el("span", { class: "panel-note", text: "setting.set · capacity.set" }),
    [
      el("div", { class: "settings-grid" }, [
        el("label", { class: "field" }, [
          el("span", { class: "field-label", text: "Time zone" }),
          el("input", { type: "text", value: timezone, disabled: true, "aria-label": "Time zone" }),
        ]),
        el("label", { class: "field" }, [
          el("span", { class: "field-label", text: "Day close time" }),
          el("input", { type: "text", value: settings?.day_close_time ?? "04:00", disabled: true, "aria-label": "Day close time" }),
        ]),
      ]),
      el("div", { class: "field" }, [
        el("span", { class: "field-label", text: "Planning days" }),
        el("div", { class: "planning-days" }, WEEKDAYS_SHORT.map((name, index) =>
          el("label", { class: `day-check ${planningDays.includes(index) ? "is-on" : ""}` }, [
            el("input", { type: "checkbox", checked: planningDays.includes(index), disabled: true }),
            el("span", { text: name }),
          ]),
        )),
      ]),
      el("div", { class: "fact-list" }, [
        el("div", {}, [el("dt", { text: "Weights" }), el("dd", { text: `${weights.execution} / ${weights.adherence} / ${weights.focus}` })]),
        el("div", {}, [el("dt", { text: "Output target" }), el("dd", { text: String(settings?.["output.weekly_target"] ?? 5) })]),
        el("div", {}, [el("dt", { text: "Reward tiers" }), el("dd", { text: tiers.map((tier) => `${Math.round(tier.min * 100)}% ${tier.reward}`).join(" · ") || "—" })]),
        el("div", {}, [el("dt", { text: "Min committed blocks" }), el("dd", { text: String(settings?.["reward.min_committed_blocks"] ?? 10) })]),
      ]),
    ],
    "settings-panel",
  );

  const capacityRows = (capacity ?? []).slice().sort((a, b) => a.weekday - b.weekday);
  const capacityPanel = panel(
    "Capacity template",
    el("span", { class: "panel-note", text: "Weekly template" }),
    el("div", { class: "table-wrap" }, el("table", { class: "capacity-table" }, [
      el("thead", {}, [el("tr", {}, [
        el("th", { text: "Day" }),
        el("th", { class: "num", text: "Minutes" }),
        el("th", { text: "Start" }),
        el("th", { text: "End" }),
      ])]),
      el("tbody", {}, capacityRows.map((row) =>
        el("tr", {}, [
          el("td", { text: WEEKDAYS_LONG[row.weekday] ?? `Day ${row.weekday}` }),
          el("td", { class: "num", text: String(row.available_min) }),
          el("td", { text: row.start_time ?? "—" }),
          el("td", { text: row.end_time ?? "—" }),
        ]),
      )),
    ])),
    "capacity-panel",
  );

  const tokensPanel = panel(
    "Design tokens on this screen",
    el("span", { class: "panel-note", text: "Switch groups in the mix bar" }),
    [
      el("p", { class: "token-copy", text: "This screen shows every group at once: the top bar and view switcher use the navigation tokens, the quick-add and buttons use the control tokens, and the panels use the surface tokens." }),
      el("div", { class: "token-grid" }, [
        ["Palette", "Page, text, accent, load states, workstream colours"],
        ["Typography", "Families, scale, weights, tabular numbers"],
        ["Density", "Spacing, row heights, lane widths, gutters"],
        ["Surfaces", "Cards, borders, shadows, radii, blur"],
        ["Controls", "Buttons, inputs, toggles, focus rings"],
        ["Navigation", "Top bar, view switcher, quick-add"],
        ["Charts", "Series colours, grids, strokes, fills"],
      ].map(([name, detail]) => el("div", { class: "token-row" }, [
        el("span", { class: "token-name", text: name }),
        el("span", { class: "token-detail", text: detail }),
      ]))),
    ],
    "tokens-panel",
  );

  section.append(el("div", { class: "settings-layout" }, [settingsPanel, capacityPanel, tokensPanel]));
  return section;
}

// States -------------------------------------------------------------------

export function loadingPanel(text) {
  return el("div", { class: "panel state-panel" }, [
    el("span", { class: "spinner", "aria-hidden": "true" }),
    el("p", { text }),
  ]);
}

export function errorPanel(title, error) {
  const code = error?.code;
  const hint =
    code === "signed_out"
      ? "Reload the page to sign in again."
      : code === "busy"
        ? "The service is busy. Try again in a moment."
        : code === "network"
          ? "Start the backend with npm run dev, then reload."
          : "Check that the backend is running and the sample week is loaded.";
  return el("div", { class: "panel state-panel is-error", role: "alert" }, [
    el("p", { class: "state-title", text: title }),
    el("p", { text: error?.message ?? "Unknown error" }),
    el("p", { class: "panel-note", text: hint }),
  ]);
}

export function fatalPanel(error) {
  return el("div", { class: "pg-fatal" }, [
    el("h1", { text: "The playground cannot reach the API" }),
    el("p", { text: error?.message ?? "Unknown error" }),
    el("p", { class: "panel-note", text: "Start the backend with npm run dev, then reload this page." }),
  ]);
}
