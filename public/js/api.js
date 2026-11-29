/**
 * The only module in public/ that calls fetch().
 *
 * Reads use GET. Writes use POST /api/ops/<name> with a JSON body. Every request is
 * same-origin and credentials are included, because Cloudflare Access (milestone D)
 * sits in front of both the page and the API.
 *
 * Error handling follows docs/handoff/M2-frontend.md section 3.1:
 * - an opaqueredirect, a 401/403 without our envelope, or a non-JSON body means signed out;
 * - 429 and 503 mean the service is busy (no retry loops here);
 * - every other error keeps the server's code, message and details.
 */

export class ApiError extends Error {
  /**
   * @param {string} code stable key to branch on, never the message text
   * @param {string} message human readable, safe to show in a toast
   * @param {unknown} details
   * @param {number} status
   */
  constructor(code, message, details = null, status = 0) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.details = details;
    this.status = status;
  }
}

const JSON_HEADERS = { "Content-Type": "application/json" };

function signedOut() {
  return new ApiError("signed_out", "Signed out, reload", null, 0);
}

function busy(status) {
  return new ApiError("busy", "Service busy, try again", null, status);
}

/** @param {Response} response */
async function readJson(response) {
  const text = await response.text();
  if (text.length === 0) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** @param {unknown} body */
function hasErrorEnvelope(body) {
  return (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "object" &&
    body.error !== null &&
    typeof body.error.code === "string" &&
    typeof body.error.message === "string"
  );
}

/**
 * @param {string} path same-origin path, already encoded
 * @param {{ method?: "GET" | "POST", body?: unknown }} [options]
 */
async function request(path, options = {}) {
  const method = options.method ?? "GET";
  let response;
  try {
    response = await fetch(path, {
      method,
      redirect: "manual",
      credentials: "same-origin",
      headers: method === "GET" ? { Accept: "application/json" } : JSON_HEADERS,
      body: method === "GET" ? undefined : JSON.stringify(options.body ?? {}),
    });
  } catch {
    throw new ApiError("network", "API not reachable", null, 0);
  }

  if (response.type === "opaqueredirect" || response.status === 0) throw signedOut();
  if (response.status === 429 || response.status === 503) throw busy(response.status);

  const body = await readJson(response);

  if (body === null) {
    if (response.status === 401 || response.status === 403) throw signedOut();
    throw new ApiError("bad_response", "Unexpected response from the server", null, response.status);
  }

  if (response.status === 401 || response.status === 403) {
    if (!hasErrorEnvelope(body)) throw signedOut();
  }

  if (!response.ok) {
    if (hasErrorEnvelope(body)) {
      throw new ApiError(body.error.code, body.error.message, body.error.details ?? null, response.status);
    }
    throw new ApiError(`http_${response.status}`, `Request failed (${response.status})`, null, response.status);
  }

  return body;
}

/** @param {Record<string, string | number | boolean | undefined | null>} params */
function query(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

const enc = encodeURIComponent;

export const api = {
  // Reads ---------------------------------------------------------------

  getHealth: () => request("/api/health"),
  getToday: () => request("/api/today"),
  getSettings: () => request("/api/settings"),
  getCapacity: () => request("/api/capacity"),
  getOps: () => request("/api/ops"),

  /** @param {string} day YYYY-MM-DD */
  getDay: (day) => request(`/api/day/${enc(day)}`),

  /** @param {string} week ISO week, for example 2026-W48 */
  getWeek: (week) => request(`/api/week/${enc(week)}`),

  /**
   * @param {string} type entity type
   * @param {Record<string, string | number | boolean | undefined | null>} [params]
   */
  listEntities: (type, params) => request(`/api/entities/${enc(type)}${query(params)}`),

  /**
   * @param {string} type
   * @param {string} id
   * @param {Record<string, string | number | boolean | undefined | null>} [params]
   */
  getEntity: (type, id, params) => request(`/api/entities/${enc(type)}/${enc(id)}${query(params)}`),

  /** @param {Record<string, string | number | undefined | null>} [params] */
  getEvents: (params) => request(`/api/events${query(params)}`),

  /**
   * @param {string} q
   * @param {Record<string, string | number | undefined | null>} [params]
   */
  search: (q, params) => request(`/api/search${query({ q, ...params })}`),

  // Writes --------------------------------------------------------------

  /**
   * Parses quick-add text. Saves nothing; still a POST, so it is only called from the app.
   * @param {string} text
   * @param {string} [today] YYYY-MM-DD, defaults to the server's today
   */
  parseQuickAdd: (text, today) =>
    request("/api/quickadd/parse", { method: "POST", body: today ? { text, today } : { text } }),

  /**
   * @param {string} name op name, for example task.create
   * @param {Record<string, unknown>} [input]
   */
  op: (name, input) => request(`/api/ops/${enc(name)}`, { method: "POST", body: input }),

  task: {
    /** @param {Record<string, unknown>} input */
    create: (input) => api.op("task.create", input),
    /** @param {Record<string, unknown>} input */
    update: (input) => api.op("task.update", input),
    /** @param {string} id */
    complete: (id) => api.op("task.complete", { id }),
    /** @param {string} id */
    reopen: (id) => api.op("task.reopen", { id }),
    /** @param {string} id */
    archive: (id) => api.op("task.archive", { id }),
  },

  event: {
    /** @param {string[]} eventIds the whole eventIds array from one op response */
    undo: (eventIds) => api.op("event.undo", { event_ids: eventIds }),
  },

  day: {
    /** @param {Record<string, unknown>} input */
    set: (input) => api.op("day.set", input),
    /** @param {string} day */
    commit: (day) => api.op("day.commit", { day }),
    /** @param {string} day */
    uncommit: (day) => api.op("day.uncommit", { day }),
  },

  weeklyOutcome: {
    /** @param {Record<string, unknown>} input */
    set: (input) => api.op("weekly_outcome.set", input),
    /** @param {string} id @param {"open" | "met" | "partly" | "missed"} status */
    setStatus: (id, status) => api.op("weekly_outcome.set_status", { id, status }),
    /** @param {string} id */
    clear: (id) => api.op("weekly_outcome.clear", { id }),
  },

  capacity: {
    /** @param {Record<string, unknown>} input */
    set: (input) => api.op("capacity.set", input),
  },

  setting: {
    /** @param {string} key @param {unknown} value */
    set: (key, value) => api.op("setting.set", { key, value }),
  },

  project: {
    /** @param {Record<string, unknown>} input */
    create: (input) => api.op("project.create", input),
  },
};

export default api;
