export interface QuickAddDraft {
  title: string;
  workstream_id: string | null;
  project_id: string | null;
  estimate_min: number | null;
  planned_day: string | null;
  is_priority: boolean;
  is_deliverable: boolean;
}

export interface QuickAddChip {
  key: string;
  field: string;
  label: string;
  token: string;
}

export interface QuickAddParse {
  input?: Record<string, unknown>;
  workstream?: { id: string; name: string } | null;
}

export function draftFromParse(parsed: QuickAddParse): QuickAddDraft;
export function chipsForDraft(draft: QuickAddDraft, parsed: QuickAddParse): QuickAddChip[];
export function removeChip(draft: QuickAddDraft, parsed: QuickAddParse, key: string): QuickAddDraft;
export function draftToInput(draft: QuickAddDraft): Record<string, unknown>;
export function canCreate(draft: QuickAddDraft): boolean;
export function draftWarnings(draft: QuickAddDraft, warnings?: string[]): string[];
