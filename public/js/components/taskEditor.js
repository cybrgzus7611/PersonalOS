/**
 * The task edit surface (a modal dialog: the swimlane scroll container would clip an anchored
 * popover) and the duplicate-title prompt from section 3.4.
 */
import { api } from "../api.js";
import { append, clear, el } from "../dom.js";
import { runOp } from "../op.js";
import { NEW_PROJECT, newProjectForm, projectSelect } from "./projectPicker.js";

/** @param {HTMLDialogElement} dialog */
function openDialog(dialog) {
  const host = document.getElementById("dialog-host");
  host?.append(dialog);
  dialog.addEventListener("close", () => dialog.remove());
  dialog.showModal();
}

/**
 * @param {{ refresh: () => void, projects: () => Array<Record<string, any>>, workstreams: () => Array<Record<string, any>>, refreshProjects: () => Promise<void> }} ctx
 * @param {Record<string, any>} task
 */
export function openTaskEditor(ctx, task) {
  const titleId = `task-${task.id}-title`;
  const estimateId = `task-${task.id}-estimate`;
  const projectId = `task-${task.id}-project`;
  const deliverableId = `task-${task.id}-deliverable`;

  const title = el("input", { class: "input", id: titleId, value: task.title });
  const estimate = el("input", {
    class: "input",
    id: estimateId,
    type: "number",
    min: 0,
    max: 1440,
    step: 5,
    value: task.estimate_min ?? "",
    placeholder: "30",
    "aria-label": "Estimate in minutes",
  });
  const deliverable = el("input", { type: "checkbox", id: deliverableId, checked: Boolean(task.is_deliverable) });

  let projectValue = task.project_id ?? null;
  let showNewProject = false;
  const projectHolder = el("div", { class: "task-editor__project" });

  function renderProject() {
    clear(projectHolder);
    append(
      projectHolder,
      projectSelect({
        id: projectId,
        value: projectValue,
        projects: ctx.projects(),
        onChange: (value) => {
          showNewProject = value === NEW_PROJECT;
          if (!showNewProject) projectValue = value || null;
          renderProject();
        },
      }),
    );
    if (!showNewProject) return;
    append(
      projectHolder,
      newProjectForm({
        idPrefix: `task-${task.id}-new-project`,
        workstreams: ctx.workstreams(),
        defaultWorkstreamId: task.workstream_id ?? null,
        onCreate: async (created) => {
          if (!created.title) return;
          const result = await runOp(ctx, () => api.project.create(created));
          const row = result.ok ? result.result?.result : null;
          if (row?.id) {
            projectValue = row.id;
            showNewProject = false;
            await ctx.refreshProjects();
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

  const dialog = el("dialog", { class: "dialog dialog--task", "aria-label": `Edit ${task.title}` }, [
    el("div", { class: "dialog__head" }, [
      el("h2", { class: "dialog__title", text: "Edit task" }),
      el("button", { class: "btn btn--icon btn--quiet", type: "button", "aria-label": "Close", text: "×", onClick: () => dialog.close() }),
    ]),
    el("div", { class: "dialog__body task-editor" }, [
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: titleId, text: "Title" }),
        title,
      ]),
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: estimateId, text: "Estimate (minutes, blank = 30)" }),
        estimate,
      ]),
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: projectId, text: "Project" }),
        projectHolder,
      ]),
      el("label", { class: "checkbox", for: deliverableId }, [deliverable, " Deliverable"]),
      el("p", { class: "field__hint", text: `Status: ${task.status}. Done tasks reopen before other edits.` }),
    ]),
    el("div", { class: "dialog__foot dialog__foot--wrap" }, [
      el("button", {
        class: "btn btn--danger",
        type: "button",
        text: "Archive",
        onClick: async () => {
          const result = await runOp(ctx, () => api.task.archive(task.id));
          if (result.ok) dialog.close();
        },
      }),
      el("button", {
        class: "btn",
        type: "button",
        text: "Move to backlog",
        disabled: task.planned_day === null,
        onClick: async () => {
          const result = await runOp(ctx, () => api.task.update({ id: task.id, planned_day: null }));
          if (result.ok) dialog.close();
        },
      }),
      el("button", { class: "btn btn--quiet", type: "button", text: "Cancel", onClick: () => dialog.close() }),
      el("button", {
        class: "btn btn--primary",
        type: "button",
        text: "Save",
        onClick: async () => {
          const value = title.value.trim();
          if (!value) {
            title.setAttribute("aria-invalid", "true");
            title.focus();
            return;
          }
          const result = await runOp(ctx, () =>
            api.task.update({
              id: task.id,
              title: value,
              estimate_min: estimate.value === "" ? null : Number(estimate.value),
              project_id: projectValue,
              is_deliverable: deliverable.checked,
            }),
          );
          if (result.ok) dialog.close();
        },
      }),
    ]),
  ]);

  openDialog(dialog);
  title.focus();
  title.select();
  return dialog;
}

/**
 * Open the editor for a task id, fetching the row first (duplicate prompt "Open existing").
 * @param {any} ctx
 * @param {string} id
 */
export async function openTaskById(ctx, id) {
  try {
    const response = await api.getEntity("task", id);
    if (response?.item) openTaskEditor(ctx, response.item);
  } catch (error) {
    const { showError } = await import("../toast.js");
    showError(error);
  }
}

/**
 * Ask what to do about a duplicate title: "existing", "anyway" or null.
 * @param {any} error ApiError with code duplicate
 * @returns {Promise<"existing" | "anyway" | null>}
 */
export function askDuplicate(error) {
  return new Promise((resolve) => {
    let answer = null;
    const finish = (value) => {
      answer = value;
      dialog.close();
    };
    const dialog = el("dialog", { class: "dialog", "aria-label": "Duplicate task" }, [
      el("div", { class: "dialog__head" }, [
        el("h2", { class: "dialog__title", text: "That task already exists" }),
        el("button", { class: "btn btn--icon btn--quiet", type: "button", "aria-label": "Close", text: "×", onClick: () => finish(null) }),
      ]),
      el("div", { class: "dialog__body" }, [
        el("p", { class: "muted", text: error?.message ?? "A task with this title already exists in that project." }),
      ]),
      el("div", { class: "dialog__foot dialog__foot--wrap" }, [
        el("button", { class: "btn", type: "button", text: "Open existing", onClick: () => finish("existing") }),
        el("button", { class: "btn", type: "button", text: "Create anyway", onClick: () => finish("anyway") }),
        el("button", { class: "btn btn--quiet", type: "button", text: "Cancel", onClick: () => finish(null) }),
      ]),
    ]);
    dialog.addEventListener("close", () => resolve(answer));
    openDialog(dialog);
  });
}
