/**
 * One wrapper for every write: run the op, toast the result, re-fetch the current view.
 * Callers that need the error (duplicate prompt) pass `{ quiet: true }`.
 */
import { showError, showSaved } from "./toast.js";

/**
 * @param {{ refresh: () => void }} ctx
 * @param {() => Promise<any>} work
 * @param {{ quiet?: boolean, onDone?: (result: any) => void }} [options]
 * @returns {Promise<{ ok: true, result: any } | { ok: false, error: any }>}
 */
export async function runOp(ctx, work, options = {}) {
  try {
    const result = await work();
    showSaved(result?.eventIds ?? [], ctx.refresh);
    if (options.onDone) options.onDone(result);
    ctx.refresh();
    return { ok: true, result };
  } catch (error) {
    if (!options.quiet) showError(error);
    return { ok: false, error };
  }
}
