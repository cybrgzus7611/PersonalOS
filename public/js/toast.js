/**
 * Toasts and the Undo flow (section 5.1).
 *
 * - A successful write shows "Saved" and offers Undo for 10 seconds when the op produced events.
 * - An op with no events shows "No change" and no Undo.
 * - Errors show the server's message, stay until dismissed, and are replaced by the next action.
 */
import { api } from "./api.js";
import { el } from "./dom.js";

const UNDO_MS = 10_000;

/** @type {HTMLElement | null} */
let current = null;
/** @type {ReturnType<typeof setTimeout> | 0} */
let timer = 0;

/** @param {unknown} error */
export function messageFor(error) {
  const candidate = /** @type {{ code?: string, message?: string }} */ (error ?? {});
  if (candidate.code === "signed_out") return "Signed out, reload";
  if (candidate.code === "busy") return "Service busy, try again";
  if (candidate.code === "conflict") return candidate.message || "Changed since. Reload and retry.";
  return candidate.message || "Something went wrong.";
}

function region() {
  return document.getElementById("toasts");
}

export function dismissToast() {
  if (timer) clearTimeout(timer);
  timer = 0;
  if (current) {
    current.remove();
    current = null;
  }
}

/** @param {string} text */
function mount(text, { error = false, undo = null } = {}) {
  dismissToast();
  const node = el("div", { class: error ? "toast toast--error" : "toast", role: error ? "alert" : "status" }, [
    el("span", { class: "toast__msg", text }),
    el("span", { class: "toast__actions" }, [
      undo
        ? el("button", { class: "btn btn--quiet btn--sm", type: "button", text: "Undo", onClick: undo })
        : null,
      el("button", {
        class: "btn btn--icon btn--sm",
        type: "button",
        "aria-label": "Dismiss",
        text: "×",
        onClick: dismissToast,
      }),
    ]),
  ]);
  region()?.append(node);
  current = node;
}

/** @param {string} text */
export function showMessage(text) {
  mount(text);
}

/** @param {unknown} error */
export function showError(error) {
  mount(messageFor(error), { error: true });
}

/**
 * @param {string[]} [eventIds]
 * @param {() => void} [refresh] re-render after an undo
 */
export function showSaved(eventIds = [], refresh) {
  if (!eventIds || eventIds.length === 0) {
    mount("No change");
    return;
  }
  mount("Saved", {
    undo: () => {
      undoEvents(eventIds, refresh);
    },
  });
  timer = setTimeout(dismissToast, UNDO_MS);
}

/**
 * @param {string[]} eventIds
 * @param {(() => void) | undefined} refresh
 */
async function undoEvents(eventIds, refresh) {
  dismissToast();
  try {
    await api.event.undo(eventIds);
    mount("Undone");
    if (refresh) refresh();
  } catch (error) {
    showError(
      /** @type {{ code: string, message: string }} */ ({
        code: /** @type {{ code?: string }} */ (error).code === "conflict" ? "conflict" : "undo_failed",
        message:
          /** @type {{ code?: string }} */ (error).code === "conflict"
            ? "Can't undo: changed since"
            : messageFor(error),
      }),
    );
  }
}
