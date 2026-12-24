/**
 * Contact form rules, shared by the mutation and the form so they always
 * agree. No Convex imports, so it is safe in the browser.
 */
export const CONTACT_LIMITS = { name: 100, email: 254, message: 4000 } as const;

export interface ContactFields {
  name: string;
  email: string;
  message: string;
}

export type ContactErrors = Partial<Record<keyof ContactFields, string>>;

export function cleanContact(fields: ContactFields): ContactFields {
  return {
    name: fields.name.trim().replace(/\s+/g, " "),
    email: fields.email.trim(),
    message: fields.message.trim(),
  };
}

/** Expects cleaned fields. An empty result means they are valid. */
export function checkContact({ name, email, message }: ContactFields): ContactErrors {
  const errors: ContactErrors = {};
  if (!name) errors.name = "Enter your name.";
  else if (name.length > CONTACT_LIMITS.name) {
    errors.name = `Keep your name under ${CONTACT_LIMITS.name} characters.`;
  }

  if (!email) errors.email = "Enter your email, so I can reply.";
  else if (
    email.length > CONTACT_LIMITS.email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    errors.email = "Enter a full email address, like name@example.com.";
  }

  if (!message) errors.message = "Write a message.";
  else if (message.length > CONTACT_LIMITS.message) {
    errors.message = `Keep your message under ${CONTACT_LIMITS.message} characters.`;
  }
  return errors;
}
