/** Shared empty, error and "coming in M4" panels. */
import { el } from "../dom.js";
import { messageFor } from "../toast.js";

/**
 * @param {{ title: string, hint?: string, actionLabel?: string, onAction?: () => void }} input
 */
export function emptyPanel(input) {
  return el("div", { class: "empty" }, [
    el("span", { class: "empty__title", text: input.title }),
    input.hint ? el("span", { class: "empty__hint", text: input.hint }) : null,
    input.actionLabel && input.onAction
      ? el("span", { class: "empty__action" }, [
          el("button", { class: "btn btn--sm", type: "button", text: input.actionLabel, onClick: input.onAction }),
        ])
      : null,
  ]);
}

/**
 * A view that could not load: say what failed and offer a retry.
 * @param {{ refresh: () => void }} ctx
 * @param {string} title
 * @param {unknown} error
 */
export function unavailable(ctx, title, error) {
  return el("section", { class: "view" }, [
    emptyPanel({
      title: `${title} is unavailable`,
      hint: messageFor(error),
      actionLabel: "Retry",
      onAction: () => ctx.refresh(),
    }),
  ]);
}

/**
 * @param {{ refresh: () => void }} ctx
 * @param {"projects" | "review"} name
 */
export function renderPlaceholder(ctx, name) {
  const isProjects = name === "projects";
  return el("section", { class: "view" }, [
    el("header", { class: "page__head" }, [
      el("div", {}, [
        el("p", { class: "label", text: isProjects ? "Projects" : "Review" }),
        el("h1", { class: "page__title", text: isProjects ? "Projects" : "Review" }),
        el("p", { class: "page__meta", text: "Coming in M4" }),
      ]),
    ]),
    el("section", { class: "panel" }, [
      el("div", { class: "panel__body" }, [
        emptyPanel({
          title: isProjects ? "The project register arrives in M4" : "The weekly review arrives in M4",
          hint: isProjects
            ? "M2 plans the week and the day. The register, health and project picker list come with the Projects view."
            : "Scores, streaks and the review ritual are M4 scope. Outcomes are edited in the week view.",
        }),
      ]),
    ]),
  ]);
}
