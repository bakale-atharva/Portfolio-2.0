import type { HistoryEntry, HowIWorkContent } from "../validators";

/** Half-written steps and entries stay in the dashboard. */
export const finishedSteps = (doc: HowIWorkContent | null) =>
  doc?.steps.filter(
    ({ title, description }) => title.trim() && description.trim(),
  ) ?? [];

export const titled = (entries: HistoryEntry[] = []) =>
  entries.filter(({ title }) => title.trim());
