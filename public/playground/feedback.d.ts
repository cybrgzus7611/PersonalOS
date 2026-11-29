/**
 * Type declarations for the playground's pure Markdown feedback builder, so
 * test/frontend can import the browser module under `tsc --noEmit`
 * (tsconfig has no allowJs and does not include public/).
 */

export interface FeedbackScreenRef {
  id: string;
  label: string;
}

export interface FeedbackPaneRef {
  pane: string;
  direction: string;
  directionName: string;
  scheme: string;
  /** Token groups: palette, type, density, surface, controls, nav, charts. */
  mix: Record<string, string | undefined>;
}

export interface FeedbackNoteRef {
  direction: string;
  directionName: string;
  screen: string;
  screenLabel: string;
  text: string;
}

export interface FeedbackInput {
  screen: string;
  screenLabel: string;
  panes: FeedbackPaneRef[];
  notes: FeedbackNoteRef[];
  screens: FeedbackScreenRef[];
}

export declare function buildFeedback(input: FeedbackInput): string;
export default buildFeedback;
