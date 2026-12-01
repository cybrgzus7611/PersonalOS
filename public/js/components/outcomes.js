/**
 * Weekly outcomes strip (section 5.3): three slots. Click a title to edit it and its project;
 * click the status chip to cycle open, met, partly, missed.
 */
import { api } from "../api.js";
import { append, clear, el } from "../dom.js";
import { NEW_PROJECT, newProjectForm, projectSelect } from "./projectPicker.js";

const STATUSES = ["open", "met", "partly", "missed"];
const STATUS_WORDS = { open: "Open", met: "Met", partly: "Partly", missed: "Missed" };
const STATUS_CLASSES = {
  open: "chip--muted",
  met: "chip--ok",
  partly: "chip--high",
  missed: "chip--over",
};

/** @param {string} status */
export function nextStatus(status) {
  return STATUSES[(STATUSES.indexOf(status) + 1) % STATUSES.length];
}

/** @param {string} status */
export function statusWord(status) {
  return STATUS_WORDS[status] ?? status;
}

/** @param {string} status */
export function statusClass(status) {
  return STATUS_CLASSES[status] ?? "chip--muted";
}

/**
 * @typedef {{
 *   week: string,
 *   outcomes: Array<Record<string, any>>,
 *   projects: Array<Record<string, any>>,
 *   workstreams: Array<Record<string, any>>,
 *   actions: { run: (work: () => Promise<any>) => Promise<any>, refreshProjects: () => Promise<void> },
 * }} OutcomesInput
 */

/**
 * @param {OutcomesInput} input
 */
export function outcomesStrip(input) {
  return el(
    "section",
    { class: "outcomes", "aria-label": "Weekly outcomes" },
    [1, 2, 3].map((position) => {
      const outcome = input.outcomes.find((entry) => entry.position === position && !entry.archived_at);
      return outcome ? filledSlot(position, outcome, input) : emptySlot(position, input);
    }),
  );
}

/**
 * @param {number} position
 * @param {Record<string, any>} outcome
 * @param {OutcomesInput} input
 */
function filledSlot(position, outcome, input) {
  const node = el("article", { class: "outcome", dataset: { position } });
  const project = outcome.project_id
    ? input.projects.find((entry) => entry.id === outcome.project_id) ?? null
    : null;

  const view = el("div", { class: "outcome__body" }, [
    el("div", { class: "outcome__head" }, [
      el("span", { class: "label", text: `Outcome ${position}` }),
      el("button", {
        class: `chip ${statusClass(outcome.status)}`,
        type: "button",
        text: statusWord(outcome.status),
        "aria-label": `Outcome ${position} status: ${statusWord(outcome.status)}. Change status`,
        onClick: () =>
          input.actions.run(() => api.weeklyOutcome.setStatus(outcome.id, nextStatus(outcome.status))),
      }),
    ]),
    el("button", {
      class: "outcome__title",
      type: "button",
      text: outcome.title,
      onClick: () => {
        clear(node);
        append(node, slotForm(position, outcome, input, () => showView()));
      },
    }),
    project ? el("span", { class: "tag", text: project.title }) : null,
  ]);

  function showView() {
    clear(node);
    append(node, view);
  }

  append(node, view);
  return node;
}

/**
 * @param {number} position
 * @param {OutcomesInput} input
 */
function emptySlot(position, input) {
  const node = el("article", { class: "outcome outcome--empty", dataset: { position } });

  function showEmpty() {
    clear(node);
    append(
      node,
      el("button", {
        class: "outcome__add",
        type: "button",
        text: `Set outcome ${position}`,
        onClick: () => {
          clear(node);
          append(node, slotForm(position, null, input, showEmpty));
        },
      }),
    );
  }

  showEmpty();
  return node;
}

/**
 * @param {number} position
 * @param {Record<string, any> | null} outcome
 * @param {OutcomesInput} input
 * @param {() => void} onClose
 */
function slotForm(position, outcome, input, onClose) {
  const prefix = `outcome-${position}-${input.week}`;
  const titleId = `${prefix}-title`;
  const projectId = `${prefix}-project`;
  const title = el("input", {
    class: "input",
    id: titleId,
    value: outcome?.title ?? "",
    placeholder: "What would make this week good?",
    "aria-label": `Outcome ${position} title`,
  });

  let projectValue = outcome?.project_id ?? null;
  let showNewProject = false;
  const holder = el("div", { class: "outcome__project" });

  function renderProject() {
    clear(holder);
    append(
      holder,
      projectSelect({
        id: projectId,
        value: projectValue,
        projects: input.projects,
        onChange: (value) => {
          showNewProject = value === NEW_PROJECT;
          projectValue = showNewProject ? projectValue : value || null;
          renderProject();
        },
      }),
    );
    if (!showNewProject) return;
    append(
      holder,
      newProjectForm({
        idPrefix: `${prefix}-new`,
        workstreams: input.workstreams,
        defaultWorkstreamId: null,
        onCreate: async (created) => {
          const result = await input.actions.run(() => api.project.create(created));
          const row = result?.ok ? result.result?.result : null;
          if (row?.id) {
            projectValue = row.id;
            showNewProject = false;
            await input.actions.refreshProjects();
            renderProject();
          }
        },
        onCancel: () => {
          showNewProject = false;
          renderProject();
        },
      }),
    );
  }
  renderProject();

  return el("form", { class: "outcome__form", onSubmit: (event) => event.preventDefault() }, [
    el("div", { class: "outcome__head" }, [
      el("label", { class: "label", for: titleId, text: `Outcome ${position}` }),
      outcome && outcome.status === "open"
        ? el("button", {
            class: "btn btn--quiet btn--sm",
            type: "button",
            text: "Remove",
            onClick: () => input.actions.run(() => api.weeklyOutcome.clear(outcome.id)),
          })
        : null,
    ]),
    title,
    holder,
    el("div", { class: "day-settings__actions" }, [
      el("button", {
        class: "btn btn--primary btn--sm",
        type: "button",
        text: "Save",
        onClick: () => {
          const value = title.value.trim();
          if (!value) return;
          input.actions.run(async () => {
            await api.weeklyOutcome.set({
              week: input.week,
              position,
              title: value,
              project_id: projectValue,
            });
            onClose();
          });
        },
      }),
      el("button", { class: "btn btn--quiet btn--sm", type: "button", text: "Cancel", onClick: onClose }),
    ]),
  ]);
}
