"use client";

import { ConvexHttpClient } from "convex/browser";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import {
  checkContact,
  cleanContact,
  CONTACT_LIMITS,
  type ContactErrors,
  type ContactFields,
} from "@/convex/lib/contact";
import { applyEnquiry, clearEnquiry, useEnquiry } from "@/lib/enquiry";

type SendState = "idle" | "sending" | "sent" | "limited" | "failed";

const FIELDS = [
  { key: "name", label: "Name", type: "text", autoComplete: "name" },
  { key: "email", label: "Email", type: "email", autoComplete: "email" },
] as const;

// 16px text on phones, or iOS zooms in when a field is focused.
const INPUT =
  "w-full rounded-[2px] border border-input bg-popover px-3 text-[16px] sm:text-[14px] text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none aria-invalid:border-destructive transition-colors";

const EMPTY = { name: "", email: "", message: "", service: "", suggested: "" };

export function ContactForm({
  email,
  services,
  onSent,
}: {
  /** Shown as a fallback when sending fails. */
  email: string;
  /** Titles to choose from. */
  services: string[];
  onSent?: () => void;
}) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [fields, setFields] = useState(EMPTY);
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<ContactErrors>({});
  const [state, setState] = useState<SendState>("idle");

  useEffect(() => {
    const apply = () => {
      const { enquiry } = useEnquiry.getState();
      if (!enquiry) return;
      setFields((previous) => ({
        ...previous,
        ...applyEnquiry(previous, enquiry),
      }));
      // The buttons still work after a message has been sent.
      setState((previous) => (previous === "sent" ? "idle" : previous));
    };
    apply();
    return useEnquiry.subscribe(apply);
  }, []);

  const change = (key: keyof ContactFields, value: string) => {
    setFields((previous) => ({ ...previous, [key]: value }));
    if (errors[key]) setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (state === "sending") return;

    const contact = cleanContact(fields);
    const problems = checkContact(contact);
    setErrors(problems);
    const first = (["name", "email", "message"] as const).find((key) => problems[key]);
    if (first) {
      setState("idle");
      form.current
        ?.querySelector<HTMLElement>(`[name="${first}"]`)
        ?.focus();
      return;
    }

    setState("sending");
    try {
      const url = process.env.NEXT_PUBLIC_CONVEX_URL;
      if (!url) throw new Error("NEXT_PUBLIC_CONVEX_URL is not set.");
      const { status } = await new ConvexHttpClient(url).mutation(
        api.messages.send,
        { ...contact, website, service: fields.service || undefined },
      );
      if (status === "sent") {
        setState("sent");
        clearEnquiry();
        setFields(EMPTY);
        onSent?.();
      } else {
        setState(status === "limited" ? "limited" : "failed");
      }
    } catch {
      setState("failed");
    }
  };

  if (state === "sent") {
    return (
      <div role="status" className="space-y-3">
        <p className="text-[20px] font-semibold leading-7 tracking-[-0.02em]">
          Message sent.
        </p>
        <p className="text-[14px] leading-6 text-muted-foreground">
          I&apos;ll reply to the email address you gave.
        </p>
        <button
          type="button"
          onClick={() => setState("idle")}
          className="inline-flex h-11 items-center border border-rule px-4 text-[13px] font-medium hover:border-foreground transition-colors cursor-pointer"
        >
          Write another
        </button>
      </div>
    );
  }

  return (
    <form ref={form} onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <div key={field.key} className="space-y-2">
            <label htmlFor={`${id}-${field.key}`} className="signal-label block">
              {field.label}
            </label>
            <input
              id={`${id}-${field.key}`}
              name={field.key}
              type={field.type}
              autoComplete={field.autoComplete}
              maxLength={CONTACT_LIMITS[field.key]}
              required
              value={fields[field.key]}
              onChange={(event) => change(field.key, event.target.value)}
              aria-invalid={errors[field.key] ? true : undefined}
              aria-describedby={
                errors[field.key] ? `${id}-${field.key}-error` : undefined
              }
              className={`${INPUT} h-11`}
            />
            <FieldError id={`${id}-${field.key}-error`} text={errors[field.key]} />
          </div>
        ))}
      </div>

      {services.length > 0 && (
        <div className="space-y-2">
          <label htmlFor={`${id}-service`} className="signal-label block">
            Service (optional)
          </label>
          <select
            id={`${id}-service`}
            name="service"
            value={fields.service}
            onChange={({ target }) =>
              setFields((previous) => ({ ...previous, service: target.value }))
            }
            className={`${INPUT} h-11`}
          >
            <option value="">Something else, or not sure</option>
            {services.map((title, index) => (
              <option key={index} value={title}>
                {title}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor={`${id}-message`} className="signal-label block">
          Message
        </label>
        <textarea
          id={`${id}-message`}
          name="message"
          rows={5}
          maxLength={CONTACT_LIMITS.message}
          required
          value={fields.message}
          onChange={(event) => change("message", event.target.value)}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? `${id}-message-error` : undefined}
          className={`${INPUT} min-h-28 resize-y py-2 leading-6`}
        />
        <FieldError id={`${id}-message-error`} text={errors.message} />
      </div>

      {/* Spam trap. Off screen rather than hidden, which some bots skip. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Leave this empty
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </label>
      </div>

      {(state === "failed" || state === "limited") && (
        <p role="alert" className="text-[13px] leading-5 text-destructive">
          {state === "limited"
            ? "Too many messages for now. Try again in an hour, or email "
            : "Couldn't send your message. Check your connection and try again, or email "}
          <a href={`mailto:${email}`} className="underline break-all">
            {email}
          </a>
          .
        </p>
      )}

      <button
        type="submit"
        disabled={state === "sending"}
        className="inline-flex h-11 items-center bg-primary px-5 text-[14px] font-medium text-primary-foreground hover:bg-primary/85 disabled:opacity-50 transition-colors cursor-pointer"
      >
        {state === "sending" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}

function FieldError({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} className="text-[12.5px] leading-5 text-destructive">
      {text}
    </p>
  );
}
