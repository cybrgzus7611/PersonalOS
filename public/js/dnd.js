/**
 * Native HTML5 drag helpers (section 5.3). Payloads are JSON strings on `text/plain`; nothing
 * leaves the page, so no data is ever read back from another document.
 */

/** @typedef {{ id: string }} DragPayload */

/**
 * @param {HTMLElement} node
 * @param {DragPayload} payload
 */
export function makeDraggable(node, payload) {
  node.draggable = true;
  node.addEventListener("dragstart", (event) => {
    if (!event.dataTransfer) return;
    event.dataTransfer.setData("text/plain", JSON.stringify(payload));
    event.dataTransfer.effectAllowed = "move";
    node.classList.add("is-dragging");
  });
  node.addEventListener("dragend", () => {
    node.classList.remove("is-dragging");
  });
}

/** @param {DragEvent} event @returns {DragPayload | null} */
export function readDrag(event) {
  if (!event.dataTransfer) return null;
  try {
    const payload = JSON.parse(event.dataTransfer.getData("text/plain"));
    return payload && typeof payload.id === "string" ? payload : null;
  } catch {
    return null;
  }
}

/**
 * Turn a node into a drop target. `onDrop` receives the dragged payload.
 * @param {HTMLElement} node
 * @param {(payload: DragPayload) => void} onDrop
 * @param {string} [activeClass]
 */
export function acceptDrop(node, onDrop, activeClass = "cell--drop") {
  node.addEventListener("dragover", (event) => {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    node.classList.add(activeClass);
  });
  node.addEventListener("dragleave", (event) => {
    if (event.relatedTarget instanceof Node && node.contains(event.relatedTarget)) return;
    node.classList.remove(activeClass);
  });
  node.addEventListener("drop", (event) => {
    event.preventDefault();
    node.classList.remove(activeClass);
    const payload = readDrag(event);
    if (payload) onDrop(payload);
  });
}
