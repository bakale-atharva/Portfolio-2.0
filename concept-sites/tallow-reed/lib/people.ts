/** Sample people. Visitors choose one, so nobody types a real name. */
export const PEOPLE = ["Ana Reyes", "Ben Holt", "Chloe Park"] as const;
export type Person = (typeof PEOPLE)[number];
