/** Tiny DOM builders. Nothing here reads HTML from a string or sets inline styles. */

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * @param {string} tag
 * @param {Record<string, unknown>} [props]
 * @param {unknown} [children]
 */
export function el(tag, props = {}, children) {
  const node = document.createElement(tag);
  apply(node, props);
  append(node, children);
  return node;
}

/**
 * @param {string} tag
 * @param {Record<string, unknown>} [attrs]
 * @param {unknown} [children]
 */
export function svg(tag, attrs = {}, children) {
  const node = document.createElementNS(SVG_NS, tag);
  apply(node, attrs, true);
  append(node, children);
  return node;
}

/** @param {ParentNode} node @param {unknown} children */
export function append(node, children) {
  if (children === undefined || children === null || children === false) return;
  if (Array.isArray(children)) {
    for (const child of children) append(node, child);
    return;
  }
  if (children instanceof Node) {
    node.appendChild(children);
    return;
  }
  node.appendChild(document.createTextNode(String(children)));
}

/** @param {ParentNode} node */
export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

/**
 * @param {Element} node
 * @param {Record<string, unknown>} props
 * @param {boolean} [isSvg]
 */
function apply(node, props, isSvg = false) {
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;

    if (key === "class") {
      node.setAttribute("class", String(value));
      continue;
    }
    if (key === "text") {
      node.textContent = String(value);
      continue;
    }
    if (key === "dataset") {
      for (const [name, dataValue] of Object.entries(/** @type {Record<string, unknown>} */ (value))) {
        if (dataValue === undefined || dataValue === null) continue;
        node.setAttribute(`data-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, String(dataValue));
      }
      continue;
    }
    if (key === "children") {
      append(node, value);
      continue;
    }
    if (!isSvg && key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), /** @type {EventListener} */ (value));
      continue;
    }
    if (key === "disabled" || key === "checked" || key === "selected" || key === "readOnly" || key === "open") {
      /** @type {any} */ (node)[key] = Boolean(value);
      continue;
    }
    if (key === "value") {
      /** @type {any} */ (node).value = value;
      continue;
    }
    node.setAttribute(key, String(value));
  }
}
