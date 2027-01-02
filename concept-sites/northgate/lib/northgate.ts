/** Northgate Jiu Jitsu: one week of classes, repeated every week. `taken` is sample members already in the class. */
export type Level = "beginners" | "all" | "kids" | "advanced";
export interface GymClass {
  id: string;
  /** 0 is Sunday. */
  weekday: number;
  start: number;
  minutes: number;
  name: string;
  level: Level;
  coach: string;
  places: number;
  taken: number;
}
const c = (id: string, weekday: number, start: number, minutes: number, name: string, level: Level, coach: string, places: number, taken: number): GymClass => ({ id, weekday, start, minutes, name, level, coach, places, taken });
const am = (h: number, m = 0) => h * 60 + m;
const pm = (h: number, m = 0) => (h === 12 ? 12 : h + 12) * 60 + m;

export const CLASSES: readonly GymClass[] = [
  c("mon-early", 1, am(6, 30), 60, "Early mats", "all", "Dana", 20, 11),
  c("mon-kids", 1, pm(4, 30), 45, "Kids", "kids", "Mei", 16, 9),
  c("mon-first", 1, pm(6), 60, "First steps", "beginners", "Luis", 14, 10),
  c("mon-gi", 1, pm(7, 15), 75, "Gi", "all", "Dana", 24, 17),
  c("tue-noon", 2, pm(12), 60, "Lunch roll", "all", "Luis", 18, 7),
  c("tue-kids", 2, pm(4, 30), 45, "Kids", "kids", "Mei", 16, 13),
  c("tue-nogi", 2, pm(6), 75, "No gi", "all", "Omar", 24, 15),
  c("tue-adv", 2, pm(7, 30), 90, "Hard rounds", "advanced", "Dana", 16, 12),
  c("wed-early", 3, am(6, 30), 60, "Early mats", "all", "Dana", 20, 8),
  c("wed-kids", 3, pm(4, 30), 45, "Kids", "kids", "Mei", 16, 10),
  c("wed-first", 3, pm(6), 60, "First steps", "beginners", "Luis", 14, 11),
  c("wed-gi", 3, pm(7, 15), 75, "Gi", "all", "Omar", 24, 14),
  c("thu-noon", 4, pm(12), 60, "Lunch roll", "all", "Luis", 18, 6),
  c("thu-kids", 4, pm(4, 30), 45, "Kids", "kids", "Mei", 16, 12),
  c("thu-nogi", 4, pm(6), 75, "No gi", "all", "Omar", 24, 18),
  c("thu-adv", 4, pm(7, 30), 90, "Hard rounds", "advanced", "Dana", 16, 13),
  c("fri-early", 5, am(6, 30), 60, "Early mats", "all", "Omar", 20, 9),
  c("fri-first", 5, pm(5, 30), 60, "First steps", "beginners", "Luis", 14, 8),
  c("fri-gi", 5, pm(6, 45), 75, "Gi", "all", "Dana", 24, 13),
  c("sat-kids", 6, am(9), 45, "Kids", "kids", "Mei", 16, 11),
  c("sat-first", 6, am(10), 60, "First steps", "beginners", "Luis", 14, 12),
  c("sat-open", 6, am(11, 15), 90, "Open mat", "all", "Omar", 30, 19),
  c("sun-first", 0, am(10), 60, "First steps", "beginners", "Dana", 14, 9),
  c("sun-open", 0, am(11, 15), 90, "Open mat", "all", "Omar", 30, 16),
];
/** A free trial works for every level except advanced. */
export const canTry = (gymClass: GymClass) => gymClass.level !== "advanced";
