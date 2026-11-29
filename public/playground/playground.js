/**
 * UI Design Playground: curation state, live API reads and the six screens.
 * Nothing here writes to the API. The only write is localStorage for the mix and notes.
 */

import { api } from "../js/api.js";
import { el, clear } from "./dom.js";
import { SCREENS, renderScreen, fatalPanel } from "./screens.js";
import { buildFeedback } from "./feedback.js";

const STORAGE_KEY = "personalos.playground.v1";
const GROUPS = ["palette", "type", "density", "surface", "controls", "nav", "charts"];

const DIRECTIONS = {
  a: { name: "Premium dark command centre", short: "Command centre", scheme: "dark" },
  b: { name: "Modern light workspace", short: "Light workspace", scheme: "light" },
  c: { name: "Editorial / information-dense", short: "Editorial", scheme: "light" },
  d: { name: "Glass / futuristic workspace", short: "Glass", scheme: "dark" },
};

const SCHEMES = {
  a: ["dark"],
  b: ["light", "dark"],
  c: ["light"],
  d: ["dark", "light"],
};

const GROUP_LABELS = {
  palette: "Palette",
  type: "Typography",
  density: "Density and spacing",
  surface: "Surfaces",
  controls: "Controls",
  nav: "Navigation",
  charts: "Charts",
};

const GROUP_ATTR = {
  palette: "data-palette",
  type: "data-type",
  density: "data-density",
  surface: "data-surface",
  controls: "data-controls",
  nav: "data-nav",
  charts: "data-charts",
};

const state = {
  screen: "today",
  compare: false,
  notesOpen: false,
  panes: [preset("a"), preset("b")],
  notes: {},
  week: null,
  day: null,
};

const data = {
  today: null,
  settings: null,
  capacity: null,
  projects: null,
  projectsError: null,
  workstreams: null,
  tasks: null,
  tasksTruncated: false,
  health: null,
  week: null,
  weekError: null,
  day: null,
  dayError: null,
};

const cache = { weeks: new Map(), days: new Map() };
let statusTimer = 0;

// State --------------------------------------------------------------------

function preset(direction, scheme) {
  const mix = {};
  for (const group of GROUPS) mix[group] = direction;
  return {
    direction,
    scheme: scheme && SCHEMES[direction]?.includes(scheme) ? scheme : DIRECTIONS[direction].scheme,
    mix,
  };
}

function normalizePane(value, fallback) {
  if (!value || typeof value !== "object") return preset(fallback);
  const direction = DIRECTIONS[value.direction] ? value.direction : fallback;
  const mix = {};
  for (const group of GROUPS) {
    const candidate = value.mix?.[group];
    mix[group] = DIRECTIONS[candidate] ? candidate : direction;
  }
  const schemes = SCHEMES[mix.palette] ?? ["dark"];
  const scheme = schemes.includes(value.scheme) ? value.scheme : schemes[0];
  return { direction, scheme, mix };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (saved && typeof saved === "object") {
      if (SCREENS.some((screen) => screen.id === saved.screen)) state.screen = saved.screen;
      state.compare = Boolean(saved.compare);
      if (Array.isArray(saved.panes) && saved.panes.length > 0) {
        state.panes = [normalizePane(saved.panes[0], "a"), normalizePane(saved.panes[1], "b")];
      }
      if (saved.notes && typeof saved.notes === "object") {
        for (const [key, value] of Object.entries(saved.notes)) {
          if (typeof value === "string") state.notes[key] = value;
        }
      }
    }
  } catch {
    // A corrupt or unavailable store falls back to the defaults.
  }

  const params = new URLSearchParams(window.location.search);
  const direction = params.get("direction");
  if (direction && DIRECTIONS[direction]) {
    state.panes[0] = preset(direction, params.get("scheme") ?? undefined);
  }
  const direction2 = params.get("direction2");
  if (direction2 && DIRECTIONS[direction2]) state.panes[1] = preset(direction2);
  const screen = params.get("screen");
  if (screen && SCREENS.some((entry) => entry.id === screen)) state.screen = screen;
  if (params.get("compare") === "1") state.compare = true;
  if (params.get("notes") === "1") state.notesOpen = true;
}

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        screen: state.screen,
        compare: state.compare,
        panes: state.panes,
        notes: state.notes,
      }),
    );
  } catch {
    // Storage is optional; the playground keeps working without it.
  }
}

function applyTokens(node, pane) {
  node.setAttribute("data-direction", pane.direction);
  node.setAttribute("data-scheme", pane.scheme);
  for (const group of GROUPS) node.setAttribute(GROUP_ATTR[group], pane.mix[group]);
}

function visiblePanes() {
  return state.compare ? state.panes.slice(0, 2) : [state.panes[0]];
}

function paneName(index) {
  return index === 0 ? "Pane A" : "Pane B";
}

function noteKey(direction, screen) {
  return `${direction}|${screen}`;
}

// Data ---------------------------------------------------------------------

function plannedTotal(week) {
  return (week?.days ?? []).reduce((total, day) => total + day.planned_min, 0);
}

function chooseDay(week) {
  if (!week || week.days.length === 0) return null;
  const committed = week.days.find((entry) => entry.committed_at);
  if (committed) return committed.day;
  return week.days.reduce((best, entry) => (entry.planned_min > best.planned_min ? entry : best), week.days[0]).day;
}

async function loadWeek(weekId) {
  if (cache.weeks.has(weekId)) return cache.weeks.get(weekId);
  const week = await api.getWeek(weekId);
  cache.weeks.set(weekId, week);
  return week;
}

async function loadDay(day) {
  if (!day) return null;
  if (cache.days.has(day)) return cache.days.get(day);
  const dayView = await api.getDay(day);
  cache.days.set(day, dayView);
  return dayView;
}

async function resolveWeek(today) {
  const current = await loadWeek(today.week);
  if (plannedTotal(current) > 0) return current;
  let nextId = current.next_week;
  for (let step = 0; step < 2; step += 1) {
    const next = await loadWeek(nextId);
    if (plannedTotal(next) > 0) return next;
    nextId = next.next_week;
  }
  return current;
}

async function loadBase() {
  data.today = await api.getToday();

  const results = await Promise.allSettled([
    api.getSettings(),
    api.getCapacity(),
    api.listEntities("project", { limit: 500 }),
    api.listEntities("workstream", { limit: 500 }),
    api.listEntities("task", { limit: 500 }),
    api.getHealth(),
  ]);

  const [settings, capacity, projects, workstreams, tasks, health] = results;

  if (settings.status === "fulfilled") data.settings = settings.value.settings;
  if (capacity.status === "fulfilled") data.capacity = capacity.value.capacity;
  if (health.status === "fulfilled") data.health = health.value;

  if (projects.status === "fulfilled") {
    data.projects = projects.value.items;
  } else {
    data.projectsError = projects.reason;
    data.projects = [];
  }

  if (workstreams.status === "fulfilled") {
    data.workstreams = workstreams.value.items;
  } else {
    data.workstreams = [];
  }

  if (tasks.status === "fulfilled") {
    data.tasks = tasks.value.items;
    data.tasksTruncated = Boolean(tasks.value.next_after);
  } else {
    data.tasks = [];
    data.tasksTruncated = false;
  }
}

async function setWeek(weekId) {
  if (!weekId) return;
  state.week = weekId;
  try {
    const week = await loadWeek(weekId);
    data.week = week;
    data.weekError = null;
    state.day = chooseDay(week);
    try {
      data.day = await loadDay(state.day);
      data.dayError = null;
    } catch (error) {
      data.day = null;
      data.dayError = error;
    }
  } catch (error) {
    data.week = null;
    data.weekError = error;
  }
  render();
}

async function openDay(day) {
  state.screen = "today";
  state.day = day;
  data.day = null;
  data.dayError = null;
  render();
  try {
    data.day = await loadDay(day);
  } catch (error) {
    data.dayError = error;
  }
  render();
}

async function goToday() {
  if (!data.today) return;
  state.week = data.today.week;
  await setWeek(data.today.week);
}

// Rendering ----------------------------------------------------------------

function render() {
  applyTokens(document.documentElement, state.panes[0]);
  document.documentElement.setAttribute("data-screen", state.screen);
  document.documentElement.setAttribute("data-compare", state.compare ? "true" : "false");
  renderControls();
  renderCuration();
  renderStage();
  renderNotes();
  updateUrl();
  saveState();
}

function renderControls() {
  const host = document.getElementById("pg-controls");
  clear(host);

  const screenSelect = el("select", {
    id: "pg-screen",
    "aria-label": "Screen",
    onChange: (event) => {
      state.screen = event.target.value;
      render();
    },
  }, SCREENS.map((screen) =>
    el("option", { value: screen.id, text: `${screen.label}`, selected: screen.id === state.screen }),
  ));

  const compare = el("input", {
    id: "pg-compare",
    type: "checkbox",
    checked: state.compare,
    onChange: (event) => {
      state.compare = event.target.checked;
      if (state.compare && state.panes.length < 2) {
        state.panes[1] = preset(state.panes[0].direction === "b" ? "a" : "b");
      }
      render();
    },
  });

  const notesButton = el("button", {
    type: "button",
    class: `btn btn-quiet ${state.notesOpen ? "is-active" : ""}`,
    text: state.notesOpen ? "Hide notes" : "Notes",
    onClick: () => {
      state.notesOpen = !state.notesOpen;
      render();
    },
  });

  const copyButton = el("button", {
    type: "button",
    class: "btn btn-primary",
    text: "Copy feedback",
    onClick: () => copyFeedback(),
  });

  const previewButton = el("button", {
    type: "button",
    class: "btn btn-quiet",
    text: "Preview",
    title: "Show the feedback Markdown",
    onClick: () => openFeedback(feedbackMarkdown(), "This is exactly what Copy feedback puts on the clipboard."),
  });

  host.append(
    el("label", { class: "pg-field" }, [el("span", { text: "Screen" }), screenSelect]),
    el("label", { class: "pg-check" }, [compare, el("span", { text: "Compare" })]),
    el("div", { class: "pg-actions" }, [notesButton, previewButton, copyButton]),
  );
}

function renderCuration() {
  const host = document.getElementById("pg-curation");
  clear(host);

  visiblePanes().forEach((pane, index) => {
    host.append(renderPaneControls(pane, index));
  });
}

function renderPaneControls(pane, index) {
  const directionSelect = el("select", {
    "aria-label": `${paneName(index)} direction`,
    onChange: (event) => {
      state.panes[index] = preset(event.target.value);
      render();
    },
  }, Object.entries(DIRECTIONS).map(([id, info]) =>
    el("option", { value: id, text: `${id.toUpperCase()} — ${info.name}`, selected: id === pane.direction }),
  ));

  const schemes = SCHEMES[pane.mix.palette] ?? ["dark"];
  const schemeSelect = el("select", {
    "aria-label": `${paneName(index)} scheme`,
    disabled: schemes.length === 1,
    onChange: (event) => {
      pane.scheme = event.target.value;
      render();
    },
  }, schemes.map((scheme) =>
    el("option", { value: scheme, text: scheme[0].toUpperCase() + scheme.slice(1), selected: scheme === pane.scheme }),
  ));

  const mixGrid = el("div", { class: "pg-mix-grid" }, GROUPS.map((group) => {
    const select = el("select", {
      "aria-label": `${paneName(index)} ${GROUP_LABELS[group]}`,
      onChange: (event) => {
        pane.mix[group] = event.target.value;
        const nextSchemes = SCHEMES[pane.mix.palette] ?? ["dark"];
        if (!nextSchemes.includes(pane.scheme)) pane.scheme = nextSchemes[0];
        render();
      },
    }, Object.keys(DIRECTIONS).map((id) =>
      el("option", { value: id, text: `${id.toUpperCase()} — ${DIRECTIONS[id].short}`, selected: id === pane.mix[group] }),
    ));
    return el("label", { class: "pg-field pg-field-compact" }, [el("span", { text: GROUP_LABELS[group] }), select]);
  }));

  return el("section", { class: "pg-pane-controls", "aria-label": `${paneName(index)} curation` }, [
    el("div", { class: "pg-pane-head" }, [
      el("span", { class: "pg-pane-label", text: paneName(index) }),
      el("label", { class: "pg-field pg-field-compact" }, [el("span", { text: "Direction" }), directionSelect]),
      el("label", { class: "pg-field pg-field-compact" }, [el("span", { text: "Scheme" }), schemeSelect]),
    ]),
    el("details", { class: "pg-mix" }, [
      el("summary", { text: "Mix and match token groups" }),
      mixGrid,
      el("div", { class: "pg-mix-foot" }, [
        el("span", { class: "pg-note", text: "Direction sets the layout and every token; a group select overrides that group only." }),
        el("button", {
          type: "button",
          class: "btn btn-quiet",
          text: "Reset to direction",
          onClick: () => {
            state.panes[index] = preset(pane.direction);
            render();
          },
        }),
      ]),
    ]),
  ]);
}

function renderStage() {
  const stage = document.getElementById("pg-stage");
  clear(stage);
  stage.classList.toggle("is-compare", state.compare);

  visiblePanes().forEach((pane, index) => {
    const paneEl = el("section", { class: "pg-pane", "aria-label": `${paneName(index)} preview` });
    applyTokens(paneEl, pane);
    paneEl.append(renderScreen(state.screen, contextFor(pane, index)));
    stage.append(paneEl);
  });
}

function contextFor(pane, index) {
  return {
    direction: pane.direction,
    pane: index,
    data: { ...data },
    state: { week: state.week, day: state.day },
    lookup: {
      projects: new Map((data.projects ?? []).map((project) => [project.id, project])),
      workstreams: new Map((data.workstreams ?? []).map((workstream) => [workstream.id, workstream])),
    },
    actions: {
      goWeek: (weekId) => setWeek(weekId),
      goToday: () => goToday(),
      openDay: (day) => openDay(day),
    },
  };
}

function renderNotes() {
  const drawer = document.getElementById("pg-notes");
  clear(drawer);
  drawer.hidden = !state.notesOpen;
  if (!state.notesOpen) return;

  const screenLabel = SCREENS.find((screen) => screen.id === state.screen)?.label ?? state.screen;
  drawer.append(
    el("div", { class: "pg-notes-head" }, [
      el("div", {}, [
        el("p", { class: "eyebrow", text: "Notes" }),
        el("h2", { text: screenLabel }),
      ]),
      el("button", {
        type: "button",
        class: "btn btn-quiet",
        text: "Close",
        onClick: () => {
          state.notesOpen = false;
          render();
        },
      }),
    ]),
  );

  const seen = new Set();
  visiblePanes().forEach((pane) => {
    if (seen.has(pane.direction)) return;
    seen.add(pane.direction);
    const key = noteKey(pane.direction, state.screen);
    const textarea = el("textarea", {
      rows: 7,
      placeholder: `What works, what to change, and what to keep for direction ${pane.direction.toUpperCase()} on this screen?`,
      "aria-label": `Notes for direction ${pane.direction.toUpperCase()} on ${screenLabel}`,
    });
    textarea.value = state.notes[key] ?? "";
    textarea.addEventListener("input", () => {
      state.notes[key] = textarea.value;
      saveState();
    });
    drawer.append(
      el("label", { class: "pg-note-block" }, [
        el("span", { class: "pg-note-label" }, [
          el("strong", { text: `Direction ${pane.direction.toUpperCase()}` }),
          el("span", { text: DIRECTIONS[pane.direction].name }),
        ]),
        textarea,
      ]),
    );
  });

  drawer.append(
    el("div", { class: "pg-notes-foot" }, [
      el("p", { class: "pg-note", text: "Notes and the current mix stay in this browser. Copy feedback gives you Markdown for the project chat." }),
      el("button", { type: "button", class: "btn btn-primary", text: "Copy feedback", onClick: () => copyFeedback() }),
    ]),
  );
}

function updateUrl() {
  const params = new URLSearchParams();
  params.set("direction", state.panes[0].direction);
  params.set("screen", state.screen);
  if (state.compare) {
    params.set("compare", "1");
    params.set("direction2", state.panes[1].direction);
  }
  if (state.panes[0].scheme !== DIRECTIONS[state.panes[0].direction].scheme) {
    params.set("scheme", state.panes[0].scheme);
  }
  try {
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
  } catch {
    // Ignore a blocked history update.
  }
}

// Feedback -----------------------------------------------------------------

function feedbackMarkdown() {
  const panes = visiblePanes().map((pane, index) => ({
    pane: paneName(index),
    direction: pane.direction,
    directionName: DIRECTIONS[pane.direction].name,
    scheme: pane.scheme,
    mix: pane.mix,
  }));

  const notes = Object.entries(state.notes)
    .filter(([, text]) => text.trim().length > 0)
    .map(([key, text]) => {
      const [direction, screen] = key.split("|");
      return {
        direction,
        directionName: DIRECTIONS[direction]?.name ?? direction,
        screen,
        screenLabel: SCREENS.find((entry) => entry.id === screen)?.label ?? screen,
        text,
      };
    });

  return buildFeedback({
    screen: state.screen,
    screenLabel: SCREENS.find((entry) => entry.id === state.screen)?.label ?? state.screen,
    panes,
    notes,
    screens: SCREENS,
  });
}

async function copyFeedback() {
  const text = feedbackMarkdown();
  try {
    await navigator.clipboard.writeText(text);
    showStatus("Feedback copied to the clipboard.");
  } catch {
    openFeedback(text, "The clipboard is unavailable. Select the text and copy it.");
  }
}

function openFeedback(text, note) {
  const dialog = document.getElementById("pg-feedback");
  const textarea = document.getElementById("pg-feedback-text");
  const message = document.getElementById("pg-feedback-note");
  textarea.value = text;
  message.textContent = note;
  if (typeof dialog.showModal === "function") {
    dialog.showModal();
  } else {
    dialog.setAttribute("open", "open");
  }
  textarea.focus();
  textarea.select();
}

function showStatus(message) {
  const status = document.getElementById("pg-status");
  status.textContent = message;
  status.classList.add("is-visible");
  window.clearTimeout(statusTimer);
  statusTimer = window.setTimeout(() => status.classList.remove("is-visible"), 3500);
}

// Boot ---------------------------------------------------------------------

async function boot() {
  loadState();
  applyTokens(document.documentElement, state.panes[0]);
  render();

  try {
    await loadBase();
  } catch (error) {
    document.getElementById("pg-stage").append(fatalPanel(error));
    return;
  }

  const requestedWeek = new URLSearchParams(window.location.search).get("week");
  try {
    let week = null;
    if (requestedWeek) {
      week = await loadWeek(requestedWeek);
    } else {
      week = await resolveWeek(data.today);
    }
    data.week = week;
    state.week = week.week;
    state.day = chooseDay(week);
    data.day = await loadDay(state.day);
  } catch (error) {
    data.weekError = error;
  }

  render();
}

document.getElementById("pg-feedback-close").addEventListener("click", () => {
  const dialog = document.getElementById("pg-feedback");
  if (typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
});

document.getElementById("pg-feedback-copy").addEventListener("click", async () => {
  const textarea = document.getElementById("pg-feedback-text");
  try {
    await navigator.clipboard.writeText(textarea.value);
    showStatus("Feedback copied to the clipboard.");
  } catch {
    textarea.focus();
    textarea.select();
    showStatus("Select the text and copy it.");
  }
});

boot();
