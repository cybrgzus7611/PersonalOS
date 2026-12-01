/**
 * Project picker (section 5.3a): active projects, "None", and an inline "New project…" form.
 * No project list, drawer or status editing in M2; that is the M4 register.
 */
import { el } from "../dom.js";

export const NEW_PROJECT = "__new";

/**
 * @param {{
 *   id: string,
 *   value: string | null,
 *   projects: Array<Record<string, any>>,
 *   onChange: (value: string) => void,
 * }} input
 */
export function projectSelect(input) {
  const options = [
    el("option", { value: "", selected: !input.value, text: "None" }),
    ...input.projects.map((project) =>
      el("option", { value: project.id, selected: project.id === input.value, text: project.title }),
    ),
    el("option", { value: NEW_PROJECT, text: "New project…" }),
  ];
  return el("select", {
    class: "select",
    id: input.id,
    "aria-label": "Project",
    onChange: (event) => input.onChange(event.target.value),
  }, options);
}

/**
 * @param {{
 *   idPrefix: string,
 *   workstreams: Array<Record<string, any>>,
 *   defaultWorkstreamId: string | null,
 *   onCreate: (input: { title: string, workstream_id: string }) => void,
 *   onCancel: () => void,
 * }} input
 */
export function newProjectForm(input) {
  const titleId = `${input.idPrefix}-title`;
  const workstreamId = `${input.idPrefix}-workstream`;
  const title = el("input", {
    class: "input",
    id: titleId,
    placeholder: "Project title",
    "aria-label": "New project title",
  });
  const workstream = el(
    "select",
    { class: "select", id: workstreamId, "aria-label": "New project workstream" },
    input.workstreams.map((entry) =>
      el("option", {
        value: entry.id,
        selected: entry.id === input.defaultWorkstreamId,
        text: entry.name,
      }),
    ),
  );
  return el("form", { class: "new-project", onSubmit: (event) => event.preventDefault() }, [
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: titleId, text: "New project" }),
      title,
    ]),
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: workstreamId, text: "Workstream" }),
      workstream,
    ]),
    el("div", { class: "day-settings__actions" }, [
      el("button", {
        class: "btn btn--primary btn--sm",
        type: "button",
        text: "Create project",
        onClick: () => input.onCreate({ title: title.value.trim(), workstream_id: workstream.value }),
      }),
      el("button", { class: "btn btn--quiet btn--sm", type: "button", text: "Cancel", onClick: input.onCancel }),
    ]),
  ]);
}
