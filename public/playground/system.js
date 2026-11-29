/**
 * Style guide helper: prints the live value of each token next to its name.
 *
 * Values come from the stylesheet that is actually loaded (getComputedStyle), so the guide
 * cannot drift from public/css/app.css. Writes textContent only: no innerHTML, no inline styles.
 */
const root = document.documentElement;
const computed = getComputedStyle(root);

for (const node of document.querySelectorAll("[data-token]")) {
  const name = node.getAttribute("data-token");
  if (!name) continue;
  const value = computed.getPropertyValue(name).trim();
  node.textContent = value || "not defined";
}
