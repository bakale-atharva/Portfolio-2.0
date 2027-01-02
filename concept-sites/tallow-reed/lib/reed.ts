/** Tallow & Reed: three questions decide which of eight documents someone needs. Order matches the 3D stacks. */
export const DOCS = [
  { id: "income", name: "Income", why: "Every form or statement that shows what you were paid." },
  { id: "bank", name: "Bank statements", why: "January to December, for each account the business uses." },
  { id: "expenses", name: "Expenses", why: "Receipts, or a list with dates and amounts." },
  { id: "payroll", name: "Payroll", why: "Your year-end payroll summary." },
  { id: "home", name: "Home office", why: "The size of the room, the size of your home, and your bills." },
  { id: "vehicle", name: "Vehicle", why: "Miles for work, miles in total, and what you spent on it." },
  { id: "last", name: "Last return", why: "The one you sent last year, with every page." },
  { id: "letters", name: "Letters", why: "Anything the tax office sent you this year." },
] as const;
export type DocId = (typeof DOCS)[number]["id"];

export const WHO = [
  { id: "me", label: "Just me" },
  { id: "both", label: "Me and my business" },
  { id: "company", label: "A company" },
] as const;
export const PAID = [
  { id: "job", label: "A job" },
  { id: "clients", label: "Clients" },
  { id: "mix", label: "Both" },
] as const;
export const HAVE = [
  { id: "payroll", label: "People on payroll" },
  { id: "home", label: "A home office" },
  { id: "vehicle", label: "A vehicle for work" },
] as const;
export interface Answers {
  who: (typeof WHO)[number]["id"];
  paid: (typeof PAID)[number]["id"];
  have: (typeof HAVE)[number]["id"][];
}

/** The checklist for a set of answers, in the order of DOCS. */
export function docsFor({ who, paid, have }: Answers): DocId[] {
  const books = who !== "me" || paid !== "job";
  const needed: Record<DocId, boolean> = {
    income: true,
    bank: books,
    expenses: books,
    payroll: have.includes("payroll"),
    home: have.includes("home"),
    vehicle: have.includes("vehicle"),
    last: true,
    letters: true,
  };
  return DOCS.filter((doc) => needed[doc.id]).map((doc) => doc.id);
}
