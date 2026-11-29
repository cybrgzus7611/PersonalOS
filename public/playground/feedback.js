/**
 * Builds the Markdown summary copied by the playground's "Copy feedback" button.
 * Pure: no DOM, no storage, no fetch. Unit-tested in test/frontend/.
 */

/**
 * @typedef {{ id: string, label: string }} ScreenRef
 * @typedef {{
 *   pane: string,
 *   direction: string,
 *   directionName: string,
 *   scheme: string,
 *   mix: Record<string, string>,
 * }} PaneRef
 * @typedef {{ direction: string, directionName: string, screen: string, screenLabel: string, text: string }} NoteRef
 */

/**
 * @param {{
 *   screen: string,
 *   screenLabel: string,
 *   panes: PaneRef[],
 *   notes: NoteRef[],
 *   screens: ScreenRef[],
 * }} input
 */
export function buildFeedback(input) {
  const { screen, screenLabel, panes, notes, screens } = input;
  const lines = [];

  lines.push("# Personal OS design feedback", "");
  lines.push(`**Screen:** ${screenLabel} (\`${screen}\`)`);
  lines.push(`**Directions in view:** ${panes.map((p) => `${p.direction} — ${p.directionName}`).join("; ")}`);
  lines.push("");

  lines.push("## Chosen mix", "");
  lines.push("| Pane | Direction | Scheme | Palette | Typography | Density | Surfaces | Controls | Navigation | Charts |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const pane of panes) {
    lines.push(
      `| ${pane.pane} | ${pane.direction} — ${pane.directionName} | ${pane.scheme} | ${[
        "palette",
        "type",
        "density",
        "surface",
        "controls",
        "nav",
        "charts",
      ]
        .map((group) => (pane.mix[group] ?? "").toUpperCase())
        .join(" | ")} |`,
    );
  }
  lines.push("");

  lines.push("## Notes", "");
  const withText = notes.filter((note) => note.text.trim().length > 0);
  if (withText.length === 0) {
    lines.push("_No notes yet._", "");
  } else {
    for (const screenRef of screens) {
      const forScreen = withText.filter((note) => note.screen === screenRef.id);
      if (forScreen.length === 0) continue;
      lines.push(`### ${screenRef.label}`, "");
      for (const note of forScreen) {
        lines.push(`**${note.direction} — ${note.directionName}**`, "");
        for (const paragraph of note.text.trim().split(/\r?\n/)) lines.push(paragraph, "");
      }
    }
    const unknown = withText.filter((note) => !screens.some((ref) => ref.id === note.screen));
    if (unknown.length > 0) {
      lines.push("### Other", "");
      for (const note of unknown) lines.push(`**${note.direction} — ${note.directionName}**`, "", note.text.trim(), "");
    }
  }

  return `${lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;
}

export default buildFeedback;
