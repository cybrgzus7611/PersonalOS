export const LOAD_WORDS: Record<string, string>;
export function loadWord(load: string | null | undefined): string;
export function loadChipClass(load: string | null | undefined): string;
export function capacityPercent(planned: number, available: number): number;
export function capacitySummary(planned: number, available: number, unestimated?: number): string;
export function targetSummary(planned: number, target: number): string;
export function targetLoad(planned: number, target: number): string;
export function planState(committedAt: string | null): string;
export function postponeBadge(count: number | null | undefined): string;
