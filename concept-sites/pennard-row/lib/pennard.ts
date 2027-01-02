/** Pennard Row: one building, six empty homes. side: 0 front, 1 right, 2 back, 3 left. floor 0 is the ground floor. */
export const HOMES = [
  { id: "2B", side: 0, floor: 1, bay: 1, plan: "studio", name: "Studio", rent: 1450, size: 410, from: "2027-01-15", line: "Faces the street. The morning sun lands on the bed." },
  { id: "3D", side: 0, floor: 2, bay: 3, plan: "one", name: "One bedroom", rent: 1890, size: 610, from: "2027-02-01", line: "Above the front door. Room for a proper sofa." },
  { id: "5A", side: 0, floor: 4, bay: 0, plan: "two", name: "Two bedroom", rent: 2640, size: 880, from: "2027-01-20", line: "Top floor, on the corner. Nobody walks above you." },
  { id: "4F", side: 1, floor: 3, bay: 1, plan: "one", name: "One bedroom", rent: 1940, size: 625, from: "2027-01-15", line: "Looks over the trees on the quiet side." },
  { id: "1G", side: 2, floor: 0, bay: 3, plan: "studio", name: "Studio", rent: 1390, size: 400, from: "2027-02-01", line: "No stairs at all, and the yard is outside." },
  { id: "4K", side: 3, floor: 3, bay: 0, plan: "two", name: "Two bedroom", rent: 2580, size: 860, from: "2027-02-15", line: "Evening light, and a table for six." },
] as const;
export type Home = (typeof HOMES)[number];

export const PROBLEMS = [
  { id: "tap", room: "Kitchen", label: "The tap won't stop dripping" },
  { id: "oven", room: "Kitchen", label: "The oven doesn't heat" },
  { id: "drain", room: "Bathroom", label: "The shower won't drain" },
  { id: "fan", room: "Bathroom", label: "The fan is broken" },
  { id: "cold", room: "Heating", label: "There's no heat" },
  { id: "door", room: "Front door", label: "The lock sticks" },
] as const;
export const URGENCY = [
  { id: "today", label: "I need help today" },
  { id: "week", label: "This week is fine" },
] as const;
/** Each repair moves through these in order. The office moves it on. */
export const STEPS = [
  { id: "reported", label: "Reported", line: "We have it. Nobody is booked yet." },
  { id: "booked", label: "Booked", line: "Sam is coming. You don't need to be in." },
  { id: "on_the_way", label: "On the way", line: "Sam has left for your home." },
  { id: "fixed", label: "Fixed", line: "It's done. Tell us if it comes back." },
] as const;
export type StepId = (typeof STEPS)[number]["id"];
/** Where the sample tenants live. None of these homes is empty. */
export const TENANTS = [
  { person: "Ana Reyes", home: "2A" },
  { person: "Ben Holt", home: "3C" },
  { person: "Chloe Park", home: "5B" },
] as const;
