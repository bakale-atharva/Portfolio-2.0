import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Visit",
};

const VISIT_ITEMS = [
  {
    label: "Hours",
    value: "Tuesday to Saturday, 9 am to 6 pm.",
  },
  {
    label: "Parking",
    value: "Free behind the building. Two spaces are step-free.",
  },
  {
    label: "Moving or cancelling",
    value: "Use the link in your booking, up to 24 hours before. It's free.",
  },
  {
    label: "Running late",
    value: "Up to 10 minutes is fine. After that we may need to move you.",
  },
  {
    label: "Medication or a health condition?",
    value: "Talk to one of our team before you book. We won't guess online.",
  },
] as const;

export default function VisitPage() {
  return (
    <div className="pw-gutter py-16 md:py-24">
      <h1 className="pw-page-heading m-0 text-ink">Before you come in.</h1>

      <dl className="mt-12 md:mt-16 border-t border-[var(--hairline)] m-0">
        {VISIT_ITEMS.map((item) => (
          <div
            key={item.label}
            className="py-7 border-b border-[var(--hairline)] grid grid-cols-1 md:grid-cols-[280px_1fr] gap-2 md:gap-8"
          >
            <dt className="font-medium text-ink">{item.label}</dt>
            <dd className="m-0 pw-prose text-ink">{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
