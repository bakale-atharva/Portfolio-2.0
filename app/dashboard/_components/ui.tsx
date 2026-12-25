"use client";

import { useId, type ButtonHTMLAttributes, type ReactNode } from "react";

export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="flex flex-col gap-2">
      <span className="signal-label">{label}</span>
      {children}
    </label>
  );
}

const inputBaseClass =
  "h-11 sm:h-9 rounded-[2px] border border-input bg-popover px-3 text-[16px] sm:text-[14px] text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none transition-colors";

export function TextInput({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  const hasWidthOrFlex = /\b(w-|flex-)/.test(className);
  return (
    <input
      {...props}
      className={`${hasWidthOrFlex ? "" : "w-full "}${inputBaseClass} ${className}`.trim()}
    />
  );
}

export function TextArea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-[2px] border border-input bg-popover px-3 py-2 text-[16px] sm:text-[14px] leading-6 text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none transition-colors resize-y min-h-20 ${props.className ?? ""}`}
    />
  );
}

export function Button({
  variant = "default",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "primary" | "danger";
}) {
  const variants = {
    default:
      "border border-rule bg-transparent text-foreground hover:border-foreground",
    primary:
      "border border-transparent bg-primary text-primary-foreground hover:bg-primary/85",
    danger:
      "border border-destructive/50 bg-transparent text-destructive hover:bg-destructive hover:text-background",
  };
  return (
    <button
      {...props}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 h-8 rounded-[2px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${variants[variant]} ${className}`}
    />
  );
}

/**
 * A label rather than a button inside one: clicking a button never reaches the
 * file input its label is for.
 */
export function UploadButton({
  children,
  accept,
  onFile,
  disabled = false,
}: {
  children: ReactNode;
  accept: string;
  onFile: (file: File) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={`inline-flex h-11 sm:h-8 shrink-0 items-center rounded-[2px] border border-rule px-3 text-[13px] font-medium whitespace-nowrap hover:border-foreground transition-colors cursor-pointer focus-within:outline focus-within:outline-ring ${disabled ? "pointer-events-none opacity-50" : ""}`}
    >
      {children}
      <input
        type="file"
        accept={accept}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // So choosing the same file again still counts.
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
    </label>
  );
}

/**
 * Settings-style ruled section (Section 9.30):
 * 260px label/description column on the left, controls on the right, closed by a `rule`.
 */
export function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-rule py-6 grid grid-cols-1 @3xl/main:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
      <div className="space-y-1.5">
        <h2 className="text-[17px] leading-6 font-semibold tracking-[-0.02em] text-foreground">
          {title}
        </h2>
        {description && (
          <p className="text-[13px] leading-5 text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      <div className="space-y-4 min-w-0">{children}</div>
    </section>
  );
}

export type SaveState = "idle" | "saving" | "saved" | "error";

export function SaveStatus({ state }: { state: SaveState }) {
  if (state === "idle") return null;
  const label =
    state === "saving"
      ? "Saving…"
      : state === "saved"
        ? "Saved"
        : "Failed to save";

  const dotClass =
    state === "error"
      ? "bg-destructive"
      : state === "saved"
        ? "bg-state-completed"
        : "bg-muted-foreground";

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-2 data text-[11px] uppercase ${
        state === "error" ? "text-destructive" : "text-muted-foreground"
      }`}
    >
      <span aria-hidden="true" className={`size-[7px] inline-block ${dotClass}`} />
      <span>{label}</span>
    </span>
  );
}

/** Up/down/delete controls for one row in an ordered list. */
export function ListRowControls({
  onMoveUp,
  onMoveDown,
  onRemove,
  canMoveUp,
  canMoveDown,
}: {
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  return (
    <div className="flex items-center gap-1 shrink-0">
      <Button
        type="button"
        aria-label="Move up"
        onClick={onMoveUp}
        disabled={!canMoveUp}
        className="size-7 px-0 data"
      >
        ↑
      </Button>
      <Button
        type="button"
        aria-label="Move down"
        onClick={onMoveDown}
        disabled={!canMoveDown}
        className="size-7 px-0 data"
      >
        ↓
      </Button>
      <Button
        type="button"
        variant="danger"
        aria-label="Remove"
        onClick={onRemove}
        className="size-7 px-0 data"
      >
        ✕
      </Button>
    </div>
  );
}

/** An editable list inside a form: nothing is saved until the form is. */
export function Rows<T extends object>({
  name,
  items,
  onChange,
  render,
}: {
  name: string;
  items: T[];
  onChange: (items: T[]) => void;
  render: (item: T, change: (fields: Partial<T>) => void) => ReactNode;
}) {
  const id = useId();
  if (items.length === 0) return null;

  function move(from: number, to: number) {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  }

  return (
    <ol className="space-y-4">
      {items.map((item, i) => (
        <li
          key={i}
          aria-labelledby={`${id}-${i}`}
          className="space-y-3 border border-rule p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span
              id={`${id}-${i}`}
              className="text-[13px] text-muted-foreground first-letter:uppercase"
            >
              {name} {i + 1}
            </span>
            <span className="flex gap-1">
              <Button
                type="button"
                className="size-11 sm:size-8 px-0"
                disabled={i === 0}
                aria-label={`Move ${name} ${i + 1} up`}
                onClick={() => move(i, i - 1)}
              >
                ↑
              </Button>
              <Button
                type="button"
                className="size-11 sm:size-8 px-0"
                disabled={i === items.length - 1}
                aria-label={`Move ${name} ${i + 1} down`}
                onClick={() => move(i, i + 1)}
              >
                ↓
              </Button>
              <Button
                type="button"
                variant="danger"
                className="size-11 sm:size-8 px-0"
                aria-label={`Remove ${name} ${i + 1}`}
                onClick={() => onChange(items.filter((_, at) => at !== i))}
              >
                ✕
              </Button>
            </span>
          </div>
          {render(item, (fields) =>
            onChange(
              items.map((other, at) =>
                at === i ? { ...other, ...fields } : other,
              ),
            ),
          )}
        </li>
      ))}
    </ol>
  );
}
