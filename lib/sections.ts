/** The homepage in reading order. Numbers, menus and links all come from here. */
const HOME_SECTIONS = [
  { id: "services", name: "Services" },
  { id: "work", name: "Work" },
  { id: "how-i-work", name: "How I work" },
  { id: "about", name: "About" },
  { id: "skills", name: "Skills" },
  { id: "contact", name: "Contact" },
] as const;

export type SectionId = (typeof HOME_SECTIONS)[number]["id"];

export const SECTION_IDS = HOME_SECTIONS.map(({ id }) => id);

export interface HomeSection {
  id: SectionId;
  name: string;
  /** "01", "02"… counting only the sections on the page. */
  step: string;
}

/** Hidden sections leave no gap in the numbering. */
export function homeSections(hidden: SectionId[] = []): HomeSection[] {
  return HOME_SECTIONS.filter(({ id }) => !hidden.includes(id)).map(
    (section, index) => ({
      ...section,
      step: String(index + 1).padStart(2, "0"),
    }),
  );
}
