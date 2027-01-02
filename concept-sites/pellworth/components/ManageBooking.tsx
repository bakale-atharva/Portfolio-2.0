"use client";

import { useMutation, useQuery } from "convex/react";
import { Link } from "@/concept-sites/pellworth/lib/nav";
import { useEffect, useRef, useState } from "react";
import { BookingErrorBoundary } from "@/concept-sites/pellworth/components/BookingErrorBoundary";
import { useBookFlower } from "@/concept-sites/pellworth/components/BookStudio";
import { WeekPicker } from "@/concept-sites/pellworth/components/WeekPicker";
import { useClock } from "@/concept-sites/pellworth/hooks/useClock";
import { useSteadySlots } from "@/concept-sites/pellworth/hooks/useSteadySlots";
import { dateInNewYork, formatClock, formatDay } from "@/concept-sites/pellworth/lib/dates";
import {
  CHANGE_CUTOFF_MS,
  failureCode,
  frontdesk,
  SLUG,
} from "@/concept-sites/pellworth/lib/frontdesk";
import { showSection } from "@/concept-sites/pellworth/lib/show-section";

function ManageBookingInner({
  token,
  onRetry,
}: {
  token: string;
  onRetry: () => void;
}) {
  const { setGoal } = useBookFlower();
  const now = useClock();

  const found = useQuery(frontdesk.booking, { slug: SLUG, token });
  const page = useQuery(frontdesk.page, { slug: SLUG });
  const rescheduleMutation = useMutation(frontdesk.reschedule);
  const cancelMutation = useMutation(frontdesk.cancel);

  const [mode, setMode] = useState<"view" | "move" | "cancel">("view");
  const [from, setFrom] = useState(() => dateInNewYork(now));
  const [date, setDate] = useState<string | null>(null);
  const [selectedStart, setSelectedStart] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  const moveHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const cancelHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const mainHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const moveButtonRef = useRef<HTMLButtonElement | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);
  // Where focus goes when the move or cancel panel closes
  const returnRef = useRef<"heading" | "move" | "cancel" | null>(null);

  const freshDays = useQuery(
    frontdesk.moveSlots,
    mode === "move" ? { slug: SLUG, token, from, now } : "skip"
  );

  const moveDays = useSteadySlots(from, freshDays);

  const waiting =
    found === undefined || (mode === "move" && moveDays === undefined);

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      setTimedOut(true);
    }, 8000);
    return () => {
      clearTimeout(timer);
      setTimedOut(false);
    };
  }, [waiting]);

  // Update flower opening
  useEffect(() => {
    if (found === undefined) return;
    if (found === null || found.booking.status !== "confirmed") {
      setGoal(-0.97);
    } else {
      setGoal(-0.1);
    }
  }, [found, setGoal]);

  // Move focus when opening move or cancel
  useEffect(() => {
    if (mode === "move") {
      showSection(moveHeadingRef.current);
    } else if (mode === "cancel") {
      showSection(cancelHeadingRef.current);
    } else {
      const target = {
        heading: mainHeadingRef,
        move: moveButtonRef,
        cancel: cancelButtonRef,
      };
      if (returnRef.current) target[returnRef.current].current?.focus();
      if (returnRef.current === "heading") window.scrollTo(0, 0);
      returnRef.current = null;
    }
  }, [mode]);

  // Booked, cancelled and not found each open with their heading focused
  const outcome = found === null ? "missing" : found?.booking.status;
  useEffect(() => {
    if (outcome !== undefined) {
      mainHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [outcome]);

  if (timedOut && waiting) {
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

  if (found === undefined) {
    return (
      <div className="py-8 min-h-[260px]" aria-busy="true">
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (found === null) {
    return (
      <div>
        <h1
          ref={mainHeadingRef}
          tabIndex={-1}
          className="pw-page-heading m-0 text-ink outline-none"
        >
          We couldn&apos;t find that booking.
        </h1>
        <div className="mt-8">
          <Link href="/book" className="pw-btn">
            Book another time
          </Link>
        </div>
      </div>
    );
  }

  const { booking } = found;

  if (booking.status === "cancelled") {
    return (
      <div>
        <h1
          ref={mainHeadingRef}
          tabIndex={-1}
          className="pw-page-heading m-0 text-ink outline-none"
        >It&apos;s cancelled.</h1>
        <div className="mt-8">
          <Link href="/book" className="pw-btn">
            Book another time
          </Link>
        </div>
      </div>
    );
  }

  if (booking.status === "completed" || booking.status === "no_show") {
    return (
      <div>
        <h1
          ref={mainHeadingRef}
          tabIndex={-1}
          className="pw-page-heading m-0 text-ink outline-none"
        >
          This visit has passed.
        </h1>
        <div className="mt-8">
          <Link href="/book" className="pw-btn">
            Book another time
          </Link>
        </div>
      </div>
    );
  }

  const canChange = now <= booking.startsAt - CHANGE_CUTOFF_MS;
  const durationMin = Math.round((booking.endsAt - booking.startsAt) / 60_000);
  const priceText = `$${Math.round(booking.priceMinor / 100).toLocaleString("en-US")}`;
  const whenText = `${formatDay(booking.startsAt)} at ${formatClock(booking.startsAt)}, New York time`;

  async function handleConfirmMove() {
    if (busy || selectedStart === null) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await rescheduleMutation({
        slug: SLUG,
        token,
        startsAt: selectedStart,
      });
      setMode("view");
      setSelectedStart(null);
      setStatusMessage("Moved.");
      returnRef.current = "heading";
    } catch (err) {
      const code = failureCode(err);
      if (code === "slot_taken") {
        setSelectedStart(null);
        setErrorMsg("Someone just took that time. Here's what's left.");
      } else if (code === "rate_limited") {
        setErrorMsg("Too many bookings in the last hour. Try again later.");
      } else {
        setErrorMsg("That didn't work. Try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmCancel() {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await cancelMutation({ slug: SLUG, token });
      setMode("view");
    } catch (err) {
      const code = failureCode(err);
      if (code === "rate_limited") {
        setErrorMsg("Too many bookings in the last hour. Try again later.");
      } else {
        setErrorMsg("That didn't work. Try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1
          ref={mainHeadingRef}
          tabIndex={-1}
          className="pw-page-heading m-0 text-ink outline-none"
        >
          You&apos;re booked.
        </h1>
        {statusMessage && (
          <p role="status" className="mt-4 mb-0 font-medium text-action">
            {statusMessage}
          </p>
        )}
      </div>

      <dl className="border-t border-[var(--hairline)] m-0">
        <div className="py-4 border-b border-[var(--hairline)] grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-1 sm:gap-6">
          <dt className="text-[15px] text-ink/75">Treatment</dt>
          <dd className="m-0 font-medium text-ink">{booking.serviceName}</dd>
        </div>
        <div className="py-4 border-b border-[var(--hairline)] grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-1 sm:gap-6">
          <dt className="text-[15px] text-ink/75">With</dt>
          <dd className="m-0 font-medium text-ink">{booking.staffName}</dd>
        </div>
        <div className="py-4 border-b border-[var(--hairline)] grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-1 sm:gap-6">
          <dt className="text-[15px] text-ink/75">When</dt>
          <dd className="m-0 font-medium text-ink pw-tabular">{whenText}</dd>
        </div>
        <div className="py-4 border-b border-[var(--hairline)] grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-1 sm:gap-6">
          <dt className="text-[15px] text-ink/75">Length and price</dt>
          <dd className="m-0 font-medium text-ink pw-tabular">
            {durationMin} minutes, {priceText}
          </dd>
        </div>
        <div className="py-4 border-b border-[var(--hairline)] grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-1 sm:gap-6">
          <dt className="text-[15px] text-ink/75">For</dt>
          <dd className="m-0 font-medium text-ink break-words">
            {booking.customer.name}, {booking.customer.email}
          </dd>
        </div>
      </dl>

      <p className="pw-prose m-0 text-[16px] text-ink">
        Keep this page&apos;s link. It&apos;s the only way back to your
        booking.
      </p>

      {errorMsg && (
        <p role="alert" className="m-0 font-medium text-ink">
          {errorMsg}
        </p>
      )}

      {(mode === "view" || !canChange) && (
        <div className="flex flex-col gap-4">
          {canChange ? (
            <>
              <div className="flex flex-wrap gap-3">
                <button
                  ref={moveButtonRef}
                  type="button"
                  onClick={() => {
                    setStatusMessage(null);
                    setErrorMsg(null);
                    setSelectedStart(null);
                    setFrom(dateInNewYork(now));
                    setDate(null);
                    setMode("move");
                  }}
                  className="min-h-[48px] px-6 border border-ink bg-ground text-ink text-[16px] font-medium cursor-pointer hover:border-action hover:text-action transition-colors"
                >
                  Move it
                </button>
                <button
                  ref={cancelButtonRef}
                  type="button"
                  onClick={() => {
                    setStatusMessage(null);
                    setErrorMsg(null);
                    setMode("cancel");
                  }}
                  className="min-h-[48px] px-6 border border-ink bg-ground text-ink text-[16px] font-medium cursor-pointer hover:border-action hover:text-action transition-colors"
                >
                  Cancel it
                </button>
              </div>
              <p className="m-0 text-[15px] text-ink/75">
                You can move or cancel until 24 hours before. It&apos;s free.
              </p>
            </>
          ) : (
            <p className="m-0 text-[16px] text-ink">
              It&apos;s less than 24 hours away, so it can&apos;t be changed
              online.
            </p>
          )}
        </div>
      )}

      {canChange && mode === "move" && (
        <section className="pt-6 border-t border-[var(--hairline)] flex flex-col gap-5">
          <h2
            ref={moveHeadingRef}
            tabIndex={-1}
            className="pw-section-heading m-0 text-ink outline-none"
          >
            When suits you?
          </h2>

          <WeekPicker
            days={moveDays}
            from={from}
            date={date}
            now={now}
            maxAdvanceDays={page?.business.rules.maxAdvanceDays ?? 60}
            selected={selectedStart}
            onWeek={(nextFrom) => {
              setFrom(nextFrom);
              setDate(null);
              setSelectedStart(null);
            }}
            onDate={(d) => {
              setDate(d);
              setSelectedStart(null);
            }}
            onSelect={(ts) => setSelectedStart(ts)}
          />

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={selectedStart === null || busy}
              onClick={handleConfirmMove}
              className="pw-btn disabled:opacity-40 disabled:cursor-default"
            >
              Move it here
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setErrorMsg(null);
                returnRef.current = "move";
                setMode("view");
              }}
              className="min-h-[48px] px-6 border border-ink bg-ground text-ink text-[16px] font-medium cursor-pointer hover:border-action hover:text-action transition-colors"
            >
              Keep my time
            </button>
          </div>
        </section>
      )}

      {canChange && mode === "cancel" && (
        <section className="pt-6 border-t border-[var(--hairline)] flex flex-col gap-5">
          <h2
            ref={cancelHeadingRef}
            tabIndex={-1}
            className="pw-section-heading m-0 text-ink outline-none"
          >
            Cancel this booking?
          </h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={handleConfirmCancel}
              className="pw-btn"
            >
              Yes, cancel it
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setErrorMsg(null);
                returnRef.current = "cancel";
                setMode("view");
              }}
              className="min-h-[48px] px-6 border border-ink bg-ground text-ink text-[16px] font-medium cursor-pointer hover:border-action hover:text-action transition-colors"
            >
              Keep it
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

export function ManageBooking({ token }: { token: string }) {
  const [retryKey, setRetryKey] = useState(0);

  return (
    <BookingErrorBoundary onRetry={() => setRetryKey((k) => k + 1)}>
      <ManageBookingInner
        key={retryKey}
        token={token}
        onRetry={() => setRetryKey((k) => k + 1)}
      />
    </BookingErrorBoundary>
  );
}
