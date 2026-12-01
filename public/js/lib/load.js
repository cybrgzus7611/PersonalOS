/**
 * Load vocabulary shared by the capacity bar, day headers and lane meters (section 4.2).
 * The server decides the load; the client only turns it into a word, a class and a figure,
 * so colour is never the only signal.
 */
import { formatMinutes } from "./dates.js";

export const LOAD_WORDS = {
  ok: "On track",
  high: "High",
  over: "Over",
  off: "Off",
};

/** @param {string | null | undefined} load */
export function loadWord(load) {
  return LOAD_WORDS[load] ?? "Unknown";
}

/** Chip modifier for a load state. @param {string | null | undefined} load */
export function loadChipClass(load) {
  if (load === "ok") return "chip--ok";
  if (load === "high") return "chip--high";
  if (load === "over") return "chip--over";
  if (load === "off") return "chip--off";
  return "chip--muted";
}

/**
 * Progress value for a native <progress>, clamped to 0 to 100.
 * A day with no availability but planned work reads as full.
 * @param {number} planned
 * @param {number} available
 */
export function capacityPercent(planned, available) {
  const plannedMin = Math.max(0, Number(planned) || 0);
  const availableMin = Math.max(0, Number(available) || 0);
  if (availableMin === 0) return plannedMin > 0 ? 100 : 0;
  return Math.min(100, Math.round((plannedMin / availableMin) * 100));
}

/**
 * "3h of 7h" plus "+2 unestimated" when some tasks have no estimate.
 * @param {number} planned
 * @param {number} available
 * @param {number} [unestimated]
 */
export function capacitySummary(planned, available, unestimated = 0) {
  const base = `${formatMinutes(planned)} of ${formatMinutes(available)}`;
  return unestimated > 0 ? `${base} · +${unestimated} unestimated` : base;
}

/**
 * "330 / 420" for a lane meter.
 * @param {number} planned
 * @param {number} target
 */
export function targetSummary(planned, target) {
  return `${formatMinutes(planned)} / ${formatMinutes(target)}`;
}

/**
 * Lane meter load: over target, above 90% of it, or nothing planned.
 * @param {number} planned
 * @param {number} target
 */
export function targetLoad(planned, target) {
  if (!target || target <= 0) return planned > 0 ? "over" : "off";
  if (planned > target) return "over";
  if (planned > target * 0.9) return "high";
  if (planned === 0) return "off";
  return "ok";
}

/** Short plan-state label for the day header. @param {string | null} committedAt */
export function planState(committedAt) {
  return committedAt ? "Committed" : "Draft";
}

/** "↻2" when a task has been postponed twice or more. @param {number | null | undefined} count */
export function postponeBadge(count) {
  const value = Number(count) || 0;
  return value >= 2 ? `↻${value}` : "";
}
