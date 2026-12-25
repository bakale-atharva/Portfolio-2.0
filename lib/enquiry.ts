import { create } from "zustand";

/** What a visitor was looking at when they pressed a "start a project" button. */
export interface Enquiry {
  /** A service's title. */
  service?: string;
  /** A project's title. */
  project?: string;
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

/** Only an empty message, or our own untouched suggestion, is ever replaced. */
export function applyEnquiry(
  fields: EnquiryFields,
  { service, project }: Enquiry,
): EnquiryFields {
  const next = { ...fields, service: service ?? fields.service };
  const untouched =
    !fields.message.trim() || fields.message === fields.suggested;
  if (project && untouched) {
    next.message = next.suggested = projectMessage(project);
  }
  return next;
}
