/**
 * Boot, hash router and top bar.
 *
 * Reads the shell once (today, settings, capacity, projects, workstreams, health), then renders
 * the route. Every write calls `ctx.refresh()` (via `notify()`), which re-renders the current
 * route so server-computed load, postpone counts and ordering stay authoritative.
 */
import { api } from "./api.js";
import { append, clear } from "./dom.js";
import { formatLongDay, weekLabel } from "./lib/dates.js";
import { mountQuickAdd } from "./quickadd.js";
import { showError } from "./toast.js";
import { activeProjects, notify, state, subscribe } from "./store.js";
import { renderPlaceholder, unavailable } from "./views/placeholder.js";
import { openSettings } from "./views/settings.js";
import { renderToday } from "./views/today.js";
import { renderWeek } from "./views/week.js";

const view = document.getElementById("view");
const ROUTES = new Set(["today", "week", "projects", "review"]);

const ctx = {
  get today() {
    return state.today;
  },
  get settings() {
    return state.settings;
  },
  get capacity() {
    return state.capacity;
  },
  get route() {
    return state.route;
  },
  projects: () => activeProjects(),
  project: (id) => state.projects.find((project) => project.id === id) ?? null,
  workstreams: () => state.workstreams,
  refresh: () => notify(),
  refreshProjects: () => loadProjects(),
  refreshSettings: () => loadSettings(),
};

/** @type {number} */
let renderId = 0;

function readRoute() {
  const raw = String(location.hash || "").replace(/^#\/?/, "");
  const [name, parameter] = raw.split("/");
  if (name === "week") return { name: "week", week: parameter || state.today?.week || null };
  if (ROUTES.has(name)) return { name, week: null };
  return { name: "today", week: null };
}

/** @param {{ name: string }} route */
function applyNav(route) {
  for (const link of document.querySelectorAll("#topbar-nav .nav__item")) {
    const target = String(link.getAttribute("href") ?? "").replace(/^#\//, "");
    const active = target === route.name;
    link.classList.toggle("is-active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

async function render() {
  const id = ++renderId;
  const route = readRoute();
  state.route = route;
  applyNav(route);

  let node;
  try {
    if (route.name === "week") node = await renderWeek(ctx);
    else if (route.name === "today") node = await renderToday(ctx);
    else node = renderPlaceholder(ctx, /** @type {"projects" | "review"} */ (route.name));
  } catch (error) {
    node = unavailable(ctx, "This view", error);
  }

  if (id !== renderId) return;
  clear(view);
  append(view, node);
}

function updateTopbar() {
  const date = document.getElementById("topbar-date");
  if (date && state.today) {
    date.textContent = `${formatLongDay(state.today.day)} · ${weekLabel(state.today.week)}`;
  }

  const conn = document.getElementById("topbar-conn");
  if (!conn) return;
  if (state.health?.ok) {
    conn.dataset.state = "up";
    conn.textContent = "API connected";
  } else if (state.health) {
    conn.dataset.state = "down";
    conn.textContent = "API unhealthy";
  } else {
    conn.dataset.state = "down";
    conn.textContent = "API unreachable";
  }
}

async function loadSettings() {
  const [settings, capacity] = await Promise.allSettled([api.getSettings(), api.getCapacity()]);
  if (settings.status === "fulfilled") state.settings = settings.value.settings;
  if (capacity.status === "fulfilled") state.capacity = capacity.value.capacity ?? [];
}

async function loadProjects() {
  try {
    const response = await api.listEntities("project", { limit: 500 });
    state.projects = response.items ?? [];
  } catch (error) {
    showError(error);
  }
}

async function loadShell() {
  const [today, settings, capacity, projects, workstreams, health] = await Promise.allSettled([
    api.getToday(),
    api.getSettings(),
    api.getCapacity(),
    api.listEntities("project", { limit: 500 }),
    api.listEntities("workstream", { limit: 500 }),
    api.getHealth(),
  ]);

  if (today.status === "fulfilled") state.today = today.value;
  else state.fatal = /** @type {any} */ (today.reason);

  if (settings.status === "fulfilled") state.settings = settings.value.settings;
  if (capacity.status === "fulfilled") state.capacity = capacity.value.capacity ?? [];
  if (projects.status === "fulfilled") state.projects = projects.value.items ?? [];
  if (workstreams.status === "fulfilled") state.workstreams = workstreams.value.items ?? [];
  if (health.status === "fulfilled") state.health = health.value;

  updateTopbar();
}

function focusView() {
  view?.focus({ preventScroll: true });
}

async function boot() {
  document.getElementById("topbar-settings")?.addEventListener("click", () => {
    openSettings(ctx);
  });

  mountQuickAdd(ctx);
  subscribe(() => {
    render();
  });
  window.addEventListener("hashchange", () => {
    render();
    focusView();
  });

  if (!location.hash) history.replaceState(null, "", "#/today");

  await loadShell();

  if (state.fatal) {
    clear(view);
    append(view, unavailable(ctx, "Personal OS", state.fatal));
    return;
  }

  await render();
}

boot();
