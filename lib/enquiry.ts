import { create } from "zustand";

/** What a visitor was looking at when they pressed a "start a project" button. */
export interface Enquiry {
  /** A service's title. */
  service?: string;
  /** A project's title. */
  project?: string;
  /** A message the Twin drafted, which the visitor asked to use. */
  draft?: string;
}

/**
 * Carries it to the contact form, including from another page. Kept in memory
 * only, so nothing is saved on the visitor's device.
 */
export const useEnquiry = create<{ enquiry: Enquiry | null }>(() => ({
  enquiry: null,
}));

export const askAbout = (enquiry: Enquiry) => useEnquiry.setState({ enquiry });
export const clearEnquiry = () => useEnquiry.setState({ enquiry: null });

export interface EnquiryFields {
  service: string;
  message: string;
  /** The last message we wrote for them. */
  suggested: string;
}

export const projectMessage = (project: string) =>
  `I saw ${project} and need something like it.\n\n`;

/**
 * Only an empty message, or our own untouched suggestion, is ever replaced. A
 * draft is added below anything the visitor has already written.
 */
export function applyEnquiry(
  fields: EnquiryFields,
  { service, project, draft }: Enquiry,
): EnquiryFields {
  const next = { ...fields, service: service ?? fields.service };
  const untouched =
    !fields.message.trim() || fields.message === fields.suggested;
  if (draft && untouched) {
    next.message = next.suggested = draft;
  } else if (draft && !fields.message.includes(draft)) {
    next.message = `${fields.message.trimEnd()}\n\n${draft}`;
  } else if (project && untouched) {
    next.message = next.suggested = projectMessage(project);
  }
  return next;
}
