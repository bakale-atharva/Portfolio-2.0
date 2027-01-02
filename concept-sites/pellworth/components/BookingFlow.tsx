"use client";

import { useMutation, useQuery } from "convex/react";
import { useRouter } from "@/concept-sites/pellworth/lib/nav";
import { useEffect, useRef, useState } from "react";
import { BookingErrorBoundary } from "@/concept-sites/pellworth/components/BookingErrorBoundary";
import { useBookFlower } from "@/concept-sites/pellworth/components/BookStudio";
import { WeekPicker } from "@/concept-sites/pellworth/components/WeekPicker";
import { useClock } from "@/concept-sites/pellworth/hooks/useClock";
import { useSteadySlots } from "@/concept-sites/pellworth/hooks/useSteadySlots";
import { dateInNewYork, formatClock, formatDay } from "@/concept-sites/pellworth/lib/dates";
import {
  createBookingToken,
  failureCode,
  frontdesk,
  SLUG,
  type StaffId,
} from "@/concept-sites/pellworth/lib/frontdesk";
import { showSection } from "@/concept-sites/pellworth/lib/show-section";
import {
  formatPrice,
  formatTime,
  getTreatmentBySlug,
  TREATMENTS,
  type Treatment,
} from "@/concept-sites/pellworth/lib/treatments";

const SAMPLE_PEOPLE = [
  { name: "Ana Reyes", email: "ana.reyes@example.com" },
  { name: "Ben Holt", email: "ben.holt@example.com" },
  { name: "Chloe Park", email: "chloe.park@example.com" },
] as const;

type Step = "treatment" | "staff" | "time" | "person";

const STEP_GOAL: Record<Step, number> = {
  treatment: -0.97,
  staff: -0.62,
  time: -0.45,
  person: -0.28,
};

function BookingFlowInner({
  initialSlug,
  onRetry,
}: {
  initialSlug?: string;
  onRetry: () => void;
}) {
  const router = useRouter();
  const { setGoal } = useBookFlower();
  const now = useClock();

  const initialTreatment = initialSlug
    ? getTreatmentBySlug(initialSlug)
    : undefined;

  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(
    initialTreatment ?? null
  );
  // undefined = not chosen yet, null = Anyone
  const [staffId, setStaffId] = useState<StaffId | null | undefined>(undefined);
  const [startsAt, setStartsAt] = useState<number | null>(null);
  const [from, setFrom] = useState(() => dateInNewYork(now));
  const [date, setDate] = useState<string | null>(null);
  const [customerEmail, setCustomerEmail] = useState<string | null>(null);
  const [bookingToken, setBookingToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const prevStepRef = useRef<Step | null>(null);

  const page = useQuery(frontdesk.page, { slug: SLUG });
  const bookMutation = useMutation(frontdesk.book);

  const service =
    page && selectedTreatment
      ? page.services.find((s) => s.name === selectedTreatment.name) ?? null
      : null;

  const eligiblePeople =
    page && service
      ? page.staff.filter((p) => p.serviceIds.includes(service._id))
      : [];

  const chosenPerson =
    staffId === null
      ? null
      : eligiblePeople.find((p) => p._id === staffId) ?? null;

  const freshDays = useQuery(
    frontdesk.slots,
    page && service && staffId !== undefined
      ? {
          slug: SLUG,
          serviceId: service._id,
          staffId,
          from,
          now,
        }
      : "skip"
  );

  const days = useSteadySlots(
    `${service?._id}|${staffId}|${from}`,
    freshDays
  );

  // Detect if the chosen slot disappeared while on Question 4 (before Book it is pressed)
  const dayEntry =
    !submitting && startsAt !== null && days
      ? days.find((d) => d.date === dateInNewYork(startsAt))
      : undefined;
  const slotTaken =
    dayEntry !== undefined &&
    !dayEntry.slots.some((s) => s.startsAt === startsAt);

  // Clear it for good, so nobody is sent forward again if the time frees up
  if (slotTaken) {
    setStartsAt(null);
    setCustomerEmail(null);
    setBookingToken(null);
    setNotice("Someone just took that time. Here's what's left.");
  }

  const activeStep: Step = !selectedTreatment
    ? "treatment"
    : staffId === undefined
    ? "staff"
    : startsAt === null
    ? "time"
    : "person";

  // 8-second load timeout for queries
  const waitingForData =
    page === undefined ||
    (activeStep === "time" && days === undefined);

  useEffect(() => {
    if (!waitingForData) return;
    const timer = setTimeout(() => {
      setTimedOut(true);
    }, 8000);
    return () => {
      clearTimeout(timer);
      setTimedOut(false);
    };
  }, [waitingForData]);

  // Update flower opening on step change
  useEffect(() => {
    setGoal(STEP_GOAL[activeStep]);
  }, [activeStep, setGoal]);

  // Move focus to new heading on step transition (not initial mount)
  useEffect(() => {
    if (prevStepRef.current !== null && prevStepRef.current !== activeStep) {
      showSection(headingRef.current);
    }
    prevStepRef.current = activeStep;
  }, [activeStep]);

  function pickTreatment(t: Treatment | null) {
    setSelectedTreatment(t);
    setStaffId(undefined);
    setStartsAt(null);
    setDate(null);
    setCustomerEmail(null);
    setBookingToken(null);
    setNotice(null);
  }

  function pickStaff(id: StaffId | null | undefined) {
    setStaffId(id);
    setStartsAt(null);
    setDate(null);
    setCustomerEmail(null);
    setBookingToken(null);
    setNotice(null);
  }

  function pickTime(ts: number | null) {
    setStartsAt(ts);
    setCustomerEmail(null);
    setBookingToken(ts !== null ? createBookingToken() : null);
    setNotice(null);
  }

  function pickCustomer(email: string) {
    setCustomerEmail(email);
    if (email !== customerEmail) setBookingToken(createBookingToken());
    setNotice(null);
  }

  async function handleBook() {
    if (
      submitting ||
      !service ||
      staffId === undefined ||
      startsAt === null ||
      !customerEmail
    ) {
      return;
    }
    const sample = SAMPLE_PEOPLE.find((p) => p.email === customerEmail);
    if (!sample) return;

    const token = bookingToken ?? createBookingToken();
    if (!bookingToken) setBookingToken(token);

    setSubmitting(true);
    setNotice(null);

    try {
      await bookMutation({
        slug: SLUG,
        token,
        serviceId: service._id,
        staffId,
        startsAt,
        customer: {
          name: sample.name,
          email: sample.email,
          phone: "",
          note: "",
        },
      });
      window.scrollTo(0, 0);
      router.replace(`/book/${token}`, { scroll: false });
    } catch (err) {
      const code = failureCode(err);
      setSubmitting(false);
      if (code === "slot_taken") {
        setStartsAt(null);
        setBookingToken(null);
        setNotice("Someone just took that time. Here's what's left.");
      } else if (code === "rate_limited") {
        setNotice("Too many bookings in the last hour. Try again later.");
      } else {
        setNotice("That didn't work. Try again.");
      }
    }
  }

  if ((timedOut && waitingForData) || page === null) {
    return (
      <div className="py-8">
        <h1 className="pw-page-heading m-0 text-ink">
          We couldn&apos;t load the times. Try again.
        </h1>
        <div className="mt-8">
          <button type="button" onClick={onRetry} className="pw-btn">
            Try again
          </button>
        </div>
      </div>
    );
  }

  const finishedRows: {
    label: string;
    answer: string;
    onChange: () => void;
  }[] = [];

  if (selectedTreatment && activeStep !== "treatment") {
    finishedRows.push({
      label: "Treatment",
      answer: selectedTreatment.name,
      onChange: () => pickTreatment(null),
    });
  }
  if (
    staffId !== undefined &&
    activeStep !== "treatment" &&
    activeStep !== "staff"
  ) {
    finishedRows.push({
      label: "With",
      answer: staffId === null ? "Anyone" : chosenPerson?.name ?? "Anyone",
      onChange: () => pickStaff(undefined),
    });
  }
  if (startsAt !== null && activeStep === "person") {
    finishedRows.push({
      label: "Time",
      answer: `${formatDay(startsAt)} at ${formatClock(startsAt)}`,
      onChange: () => pickTime(null),
    });
  }

  return (
    <div className="flex flex-col gap-8">
      {finishedRows.length > 0 && (
        <ul className="list-none p-0 border-t border-[var(--hairline)] m-0">
          {finishedRows.map((row) => (
            <li
              key={row.label}
              className="py-1 border-b border-[var(--hairline)] grid grid-cols-[96px_1fr_auto] items-baseline gap-4"
            >
              <span className="text-[15px] text-ink/75">{row.label}</span>
              <span className="m-0 font-medium text-ink min-w-0 break-words">
                {row.answer}
              </span>
              <button
                type="button"
                onClick={row.onChange}
                className="min-h-[48px] px-3 text-[15px] font-medium underline underline-offset-4 text-ink hover:text-action bg-transparent border-0 cursor-pointer"
              >
                Change
              </button>
            </li>
          ))}
        </ul>
      )}

      {notice && (
        <p role="alert" className="m-0 font-medium text-ink">
          {notice}
        </p>
      )}

      {activeStep === "treatment" && (
        <section aria-labelledby="book-step-heading" className="scroll-mt-4">
          <h1
            id="book-step-heading"
            ref={headingRef}
            tabIndex={-1}
            className="pw-page-heading m-0 text-ink outline-none"
          >
            What would you like?
          </h1>

          <ul className="mt-10 border-t border-[var(--hairline)] list-none m-0 p-0">
            {TREATMENTS.map((treatment) => (
              <li
                key={treatment.slug}
                className="border-b border-[var(--hairline)]"
              >
                <button
                  type="button"
                  onClick={() => pickTreatment(treatment)}
                  className="w-full min-h-[48px] py-6 px-0 text-left bg-transparent border-0 cursor-pointer flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-6 text-ink hover:text-action transition-colors"
                >
                  <span className="pw-treatment-name">{treatment.name}</span>
                  <span className="pw-tabular flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[16px] shrink-0">
                    <span>{formatTime(treatment)}</span>
                    <span className="font-medium">
                      {formatPrice(treatment.priceUsd)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {activeStep === "staff" && (
        <section aria-labelledby="book-step-heading" className="scroll-mt-4">
          <h1
            id="book-step-heading"
            ref={headingRef}
            tabIndex={-1}
            className="pw-page-heading m-0 text-ink outline-none"
          >
            Who with?
          </h1>

          {page === undefined ? (
            <div className="mt-10 min-h-[200px] border-t border-[var(--hairline)]" />
          ) : (
            <ul className="mt-10 border-t border-[var(--hairline)] list-none m-0 p-0">
              <li className="border-b border-[var(--hairline)]">
                <button
                  type="button"
                  onClick={() => pickStaff(null)}
                  className="w-full min-h-[48px] py-6 px-0 text-left bg-transparent border-0 cursor-pointer flex items-baseline justify-between gap-4 text-ink hover:text-action transition-colors"
                >
                  <span className="pw-treatment-name">Anyone</span>
                </button>
              </li>
              {eligiblePeople.map((person) => (
                <li
                  key={person._id}
                  className="border-b border-[var(--hairline)]"
                >
                  <button
                    type="button"
                    onClick={() => pickStaff(person._id)}
                    className="w-full min-h-[48px] py-6 px-0 text-left bg-transparent border-0 cursor-pointer flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-6 text-ink hover:text-action transition-colors"
                  >
                    <span className="pw-treatment-name">{person.name}</span>
                    {person.title && (
                      <span className="text-[16px] text-ink/75">
                        {person.title}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {activeStep === "time" && page && (
        <section aria-labelledby="book-step-heading" className="scroll-mt-4">
          <h1
            id="book-step-heading"
            ref={headingRef}
            tabIndex={-1}
            className="pw-page-heading m-0 text-ink outline-none"
          >
            When suits you?
          </h1>

          <div className="mt-6">
            <WeekPicker
              days={days}
              from={from}
              date={date}
              now={now}
              maxAdvanceDays={page.business.rules.maxAdvanceDays}
              selected={startsAt}
              onWeek={(nextFrom) => {
                setFrom(nextFrom);
                setDate(null);
              }}
              onDate={(d) => setDate(d)}
              onSelect={(ts) => pickTime(ts)}
            />
          </div>
        </section>
      )}

      {activeStep === "person" && (
        <section aria-labelledby="book-step-heading" className="scroll-mt-4">
          <h1
            id="book-step-heading"
            ref={headingRef}
            tabIndex={-1}
            className="pw-page-heading m-0 text-ink outline-none"
          >
            Who&apos;s coming?
          </h1>
          <p className="pw-prose mt-3 mb-0 text-ink">
            These are sample people, so there&apos;s nothing to type.
          </p>

          <ul className="mt-6 border-t border-[var(--hairline)] list-none m-0 p-0">
            {SAMPLE_PEOPLE.map((person) => {
              const isChosen = customerEmail === person.email;
              return (
                <li
                  key={person.email}
                  className="border-b border-[var(--hairline)]"
                >
                  <button
                    type="button"
                    aria-pressed={isChosen}
                    onClick={() => pickCustomer(person.email)}
                    className={`w-full min-h-[48px] py-4 px-4 text-left border-0 cursor-pointer flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-6 transition-colors ${
                      isChosen
                        ? "bg-action text-ground"
                        : "bg-transparent text-ink hover:bg-ink/[0.04]"
                    }`}
                  >
                    <span className="pw-treatment-name">{person.name}</span>
                    <span className="text-[16px] opacity-80">
                      {person.email}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-8">
            <button
              type="button"
              disabled={!customerEmail || submitting}
              onClick={handleBook}
              className="pw-btn disabled:opacity-40 disabled:cursor-default"
            >
              {submitting ? "Booking…" : "Book it"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

export function BookingFlow({ initialSlug }: { initialSlug?: string }) {
  const [retryKey, setRetryKey] = useState(0);

  return (
    <BookingErrorBoundary onRetry={() => setRetryKey((k) => k + 1)}>
      <BookingFlowInner
        key={retryKey}
        initialSlug={initialSlug}
        onRetry={() => setRetryKey((k) => k + 1)}
      />
    </BookingErrorBoundary>
  );
}
