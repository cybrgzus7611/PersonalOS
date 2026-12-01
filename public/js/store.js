/**
 * In-memory state and a tiny pub/sub. Everything that survives a render lives here; views read
 * from `state` and call `notify()` after a write so the shell re-renders the current route.
 */

export const state = {
  /** @type {{ day: string, week: string, weekday: number, timezone: string } | null} */
  today: null,
  /** @type {Record<string, unknown> | null} */
  settings: null,
  /** @type {Array<{ weekday: number, available_min: number, start_time: string, end_time: string }>} */
  capacity: [],
  /** @type {Array<Record<string, any>>} */
  projects: [],
  /** @type {Array<Record<string, any>>} */
  workstreams: [],
  /** @type {{ ok: boolean, migrations: string[] } | null} */
  health: null,
  /** @type {{ name: string, week: string | null }} */
  route: { name: "today", week: null },
  /** @type {Error | null} */
  fatal: null,
};

const listeners = new Set();

/** @param {() => void} listener */
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notify() {
  for (const listener of [...listeners]) listener();
}

/** @param {string} id */
export function projectById(id) {
  if (!id) return null;
  return state.projects.find((project) => project.id === id) ?? null;
}

/** Active, unarchived projects, alphabetical for the picker. */
export function activeProjects() {
  return state.projects
    .filter((project) => project.status === "active" && !project.archived_at)
    .sort((a, b) => String(a.title).localeCompare(String(b.title)));
}

/** Capacity template row for a weekday (0 = Monday). @param {number} weekday */
export function templateFor(weekday) {
  return state.capacity.find((row) => row.weekday === weekday) ?? null;
}

/** @param {number} weekday */
export function templateMinutes(weekday) {
  return templateFor(weekday)?.available_min ?? 0;
}
