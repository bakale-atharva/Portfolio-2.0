"use client";

import { useMutation, useQuery } from "convex/react";
import { Link } from "@/concept-sites/northgate/lib/nav";
import { useEffect, useRef, useState } from "react";
import { NorthgateConvex } from "@/concept-sites/northgate/components/NorthgateConvex";
import { failureCode, northgate } from "@/concept-sites/northgate/lib/backend";
import { CLASSES } from "@/concept-sites/northgate/lib/northgate";
import { formatDay, formatMinutes } from "@/concept-sites/northgate/lib/time";

function TrialBookingInner({ token }: { token: string }) {
  const trial = useQuery(northgate.get, { token });
  const cancelMutation = useMutation(northgate.cancel);

  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  const askRef = useRef<HTMLHeadingElement | null>(null);
  const doneRef = useRef<HTMLHeadingElement | null>(null);
  const cancelled = trial?.status === "cancelled";

  useEffect(() => {
    if (confirmingCancel) {
      askRef.current?.focus();
      askRef.current?.parentElement?.scrollIntoView({ block: "nearest" });
    }
  }, [confirmingCancel]);

  useEffect(() => {
    if (cancelled) doneRef.current?.focus();
  }, [cancelled]);

  const waiting = trial === undefined;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setTimedOut(true), 8000);
    return () => clearTimeout(timer);
  }, [waiting]);

  if (timedOut && waiting) {
    return (
      <div className="flex-1 bg-chalk text-black ng-gutter py-16 md:py-24">
        <h1 className="ng-display text-[48px] md:text-[72px] m-0">
          We couldn&apos;t load this. Try again.
        </h1>
        <div className="mt-8">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="ng-btn-black"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (trial === undefined) {
    return (
      <div className="flex-1 bg-chalk text-black ng-gutter py-16" aria-busy="true">
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (trial === null) {
    return (
      <div className="flex-1 bg-chalk text-black ng-gutter py-16 md:py-24">
        <h1 className="ng-display text-[48px] md:text-[72px] m-0">
          WE COULDN&apos;T FIND THAT BOOKING.
        </h1>
        <div className="mt-8">
          <Link href="/#week" className="ng-btn-black">
            SEE THE WEEK
          </Link>
        </div>
      </div>
    );
  }

  if (trial.status === "cancelled") {
    return (
      <div className="flex-1 bg-chalk text-black ng-gutter py-16 md:py-24">
        <h1
          ref={doneRef}
          tabIndex={-1}
          className="ng-display text-[56px] md:text-[88px] m-0"
        >
          IT&apos;S CANCELLED.
        </h1>
        <div className="mt-8">
          <Link href="/#week" className="ng-btn-black">
            PICK ANOTHER
          </Link>
        </div>
      </div>
    );
  }

  const gymClass = CLASSES.find((c) => c.id === trial.classId);
  const weekdayUpper = formatDay(trial.day, { weekday: "long" }).toUpperCase();
  const whenFull = gymClass
    ? `${formatDay(trial.day, {
        weekday: "long",
        month: "long",
        day: "numeric",
      })} at ${formatMinutes(gymClass.start)}`
    : trial.day;

  async function handleCancel() {
    if (busy) return;
    setBusy(true);
    setErrorText(null);
    try {
      await cancelMutation({ token });
      setConfirmingCancel(false);
    } catch (err) {
      const code = failureCode(err);
      if (code === "rate_limited") {
        setErrorText("Too many tries in the last hour. Try again later.");
      } else {
        setErrorText("That didn't work. Try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex-1 bg-yellow text-black ng-gutter py-14 md:py-20">
      <div className="max-w-3xl">
        <h1 className="ng-display text-[64px] md:text-[112px] leading-[0.86] m-0">
          SEE YOU {weekdayUpper}.
        </h1>

        <dl className="mt-10 border-t-[3px] border-black m-0">
          <div className="py-4 border-b-[3px] border-black grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-1 sm:gap-6">
            <dt className="ng-display text-[20px]">Class</dt>
            <dd className="m-0 font-medium text-[20px]">
              {gymClass?.name ?? trial.classId}
            </dd>
          </div>
          <div className="py-4 border-b-[3px] border-black grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-1 sm:gap-6">
            <dt className="ng-display text-[20px]">When</dt>
            <dd className="m-0 font-medium text-[20px] ng-tabular">
              {whenFull}
            </dd>
          </div>
          <div className="py-4 border-b-[3px] border-black grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-1 sm:gap-6">
            <dt className="ng-display text-[20px]">Coach</dt>
            <dd className="m-0 font-medium text-[20px]">
              {gymClass?.coach ?? ""}
            </dd>
          </div>
          <div className="py-4 border-b-[3px] border-black grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-1 sm:gap-6">
            <dt className="ng-display text-[20px]">Who</dt>
            <dd className="m-0 font-medium text-[20px]">{trial.person}</dd>
          </div>
        </dl>

        <p className="mt-4 mb-0 text-[15px] font-medium">
          Times are in New York.
        </p>

        <p className="mt-6 mb-0 text-[18px]">
          Keep this page&apos;s link. It&apos;s the only way back to your
          booking.
        </p>

        {errorText && (
          <p role="alert" className="mt-6 mb-0 font-medium">
            {errorText}
          </p>
        )}

        {!confirmingCancel ? (
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/#week" className="ng-btn-black">
              SEE THE WEEK
            </Link>
            <button
              type="button"
              onClick={() => setConfirmingCancel(true)}
              className="min-h-[48px] px-6 border-[3px] border-black bg-transparent text-black ng-display text-[20px] cursor-pointer hover:bg-black hover:text-chalk transition-colors"
            >
              CANCEL IT
            </button>
          </div>
        ) : (
          <div className="mt-8 pt-6 border-t-[3px] border-black">
            <h2
              ref={askRef}
              tabIndex={-1}
              className="ng-display text-[36px] m-0"
            >Cancel this class?</h2>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleCancel}
                className="ng-btn-black"
              >
                YES, CANCEL
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmingCancel(false)}
                className="min-h-[48px] px-6 border-[3px] border-black bg-transparent text-black ng-display text-[20px] cursor-pointer hover:bg-black hover:text-chalk transition-colors"
              >
                KEEP IT
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function TrialBooking({ token }: { token: string }) {
  return (
    <NorthgateConvex>
      <TrialBookingInner token={token} />
    </NorthgateConvex>
  );
}
