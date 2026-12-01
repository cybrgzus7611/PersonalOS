/**
 * Quick add (sections 4.5 and 5.3a): parse the text, show each field as a removable chip, let the
 * user pick a project, then send the parsed input to task.create.
 */
import { api } from "./api.js";
import { append, clear, el } from "./dom.js";
import { askDuplicate, openTaskById } from "./components/taskEditor.js";
import { NEW_PROJECT, newProjectForm, projectSelect } from "./components/projectPicker.js";
import {
  canCreate,
  chipsForDraft,
  draftFromParse,
  draftToInput,
  draftWarnings,
  removeChip,
} from "./lib/quickadd.js";
import { runOp } from "./op.js";
import { showError } from "./toast.js";

/**
 * @param {{ today: { day: string } | null, projects: () => Array<Record<string, any>>, workstreams: () => Array<Record<string, any>>, refresh: () => void, refreshProjects: () => Promise<void> }} ctx
 */
export function mountQuickAdd(ctx) {
  const host = document.getElementById("quickadd");
  if (!host) return;

  const input = el("input", {
    class: "input quickadd__input",
    id: "quickadd-input",
    type: "text",
    placeholder: "Quick add · prod: SOP template 45m tue !",
    "aria-label": "Quick add a task",
    autocomplete: "off",
  });
  const panel = el("div", {
    class: "quickadd__panel",
    role: "dialog",
    "aria-label": "Quick add preview",
  });
  panel.hidden = true;
  append(host, [input, panel]);

  /** @type {import("./lib/quickadd.js").QuickAddDraft | null} */
  let draft = null;
  /** @type {any} */
  let parsed = null;
  /** @type {string[]} */
  let warnings = [];
  /** @type {string | null} */
  let projectValue = null;
  let showNewProject = false;

  function close() {
    draft = null;
    parsed = null;
    warnings = [];
    projectValue = null;
    showNewProject = false;
    panel.hidden = true;
    clear(panel);
  }

  async function parse() {
    const text = input.value.trim();
    if (!text) {
      close();
      return;
    }
    try {
      const response = await api.parseQuickAdd(text, ctx.today?.day);
      parsed = response;
      draft = draftFromParse(response);
      warnings = response.warnings ?? [];
      projectValue = null;
      showNewProject = false;
      render();
    } catch (error) {
      showError(error);
    }
  }

  function render() {
    if (!draft) return;
    clear(panel);
    panel.hidden = false;

    const chips = chipsForDraft(draft, parsed).map((chip) =>
      el(
        "button",
        {
          class: "chip chip--removable",
          type: "button",
          "aria-label": `Remove ${chip.label}`,
          onClick: () => {
            draft = removeChip(draft, parsed, chip.key);
            render();
          },
        },
        [chip.label, el("span", { class: "chip__x", "aria-hidden": "true", text: "×" })],
      ),
    );

    const projectHolder = el("div", { class: "quickadd__project" });
    const projectField = el("div", { class: "field" }, [
      el("label", { class: "field__label", for: "quickadd-project", text: "Project" }),
      projectHolder,
    ]);

    function renderProject() {
      clear(projectHolder);
      append(
        projectHolder,
        projectSelect({
          id: "quickadd-project",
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
          idPrefix: "quickadd-new-project",
          workstreams: ctx.workstreams(),
          defaultWorkstreamId: draft?.workstream_id ?? null,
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

    const warningList = draftWarnings(draft, warnings);
    const create = el("button", {
      class: "btn btn--primary btn--sm",
      type: "button",
      text: "Create task",
      disabled: !canCreate(draft),
      onClick: () => submit(),
    });

    append(panel, [
      el("div", { class: "quickadd__head" }, [
        el("span", { class: "label", text: "New task" }),
        el("span", { class: "quickadd__hint", text: "Enter to parse, then Create" }),
      ]),
      chips.length ? el("div", { class: "quickadd__chips" }, chips) : null,
      projectField,
      warningList.length
        ? el("ul", { class: "quickadd__warn" }, warningList.map((text) => el("li", { text })))
        : null,
      el("div", { class: "quickadd__actions" }, [
        create,
        el("button", { class: "btn btn--quiet btn--sm", type: "button", text: "Cancel", onClick: close }),
      ]),
    ]);

    panel.onkeydown = (event) => {
      if (event.key === "Enter" && !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        if (canCreate(draft)) submit();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        input.focus();
      }
    };
  }

  async function submit() {
    if (!draft || !canCreate(draft)) return;
    const payload = draftToInput({
      ...draft,
      project_id: projectValue,
    });
    const result = await runOp(ctx, () => api.task.create(payload), { quiet: true });
    if (result.ok) {
      close();
      input.value = "";
      input.focus();
      return;
    }
    if (result.error?.code === "duplicate") {
      const answer = await askDuplicate(result.error);
      if (answer === "anyway") {
        await runOp(ctx, () => api.task.create({ ...payload, allow_duplicate: true }));
        close();
        input.value = "";
      } else if (answer === "existing") {
        close();
        input.value = "";
        await openTaskById(ctx, result.error.details?.task_id);
      }
      return;
    }
    showError(result.error);
  }

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      parse();
    }
    if (event.key === "Escape") {
      close();
      input.blur();
    }
  });

  document.addEventListener("keydown", (event) => {
    const target = event.target;
    const typing =
      target instanceof HTMLElement &&
      (target.closest("input, textarea, select, [contenteditable='true']") !== null ||
        target.isContentEditable);
    if (typing) return;
    if (event.key === "/" || (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey))) {
      event.preventDefault();
      input.focus();
      input.select();
    }
  });

  document.addEventListener("click", (event) => {
    if (panel.hidden) return;
    if (event.target instanceof Node && host.contains(event.target)) return;
    close();
  });
}
