"use client";

import { useMutation, useQuery } from "convex/react";
import { Link } from "@/concept-sites/pennard-row/lib/nav";
import { useEffect, useState } from "react";
import { PennardConvex } from "@/concept-sites/pennard-row/components/PennardConvex";
import { failureCode, pennard } from "@/concept-sites/pennard-row/lib/backend";
import { PROBLEMS, STEPS, type StepId } from "@/concept-sites/pennard-row/lib/pennard";
import { formatMoment } from "@/concept-sites/pennard-row/lib/time";

const NEXT_LABEL: Record<Exclude<StepId, "fixed">, string> = {
  reported: "Book someone",
  booked: "Sam has left",
  on_the_way: "Mark it fixed",
};

function RepairOfficeInner({ token }: { token: string }) {
  const repair = useQuery(pennard.get, { token });
  const advanceMutation = useMutation(pennard.advance);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  const waiting = repair === undefined;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setTimedOut(true), 8000);
    return () => clearTimeout(timer);
  }, [waiting]);

  if (timedOut && waiting) {
    return (
      <div className="pr-gutter py-16 md:py-24 bg-ink text-paper flex-1">
        <h1 className="pr-heading text-[40px] md:text-[64px] m-0">
          We couldn&apos;t load this. Try again.
        </h1>
        <div className="mt-8">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[48px] px-6 bg-paper text-ink border-2 border-paper font-medium cursor-pointer"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (repair === undefined) {
    return (
      <div className="pr-gutter py-16 bg-ink text-paper flex-1" aria-busy="true">
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (repair === null) {
    return (
      <div className="pr-gutter py-16 md:py-24 bg-ink text-paper flex-1">
        <h1 className="pr-heading text-[40px] md:text-[64px] m-0">
          We couldn&apos;t find that repair.
        </h1>
        <div className="mt-8">
          <Link
            href="/repair"
            className="min-h-[48px] px-6 bg-paper text-ink border-2 border-paper font-medium inline-flex items-center no-underline"
          >
            Report a repair
          </Link>
        </div>
      </div>
    );
  }

  const currentStepId = repair.history[repair.history.length - 1]?.step ?? "reported";
  const currentStep = STEPS.find((s) => s.id === currentStepId) ?? STEPS[0];
  const problemLabel =
    PROBLEMS.find((p) => p.id === repair.problem)?.label ?? repair.problem;

  async function handleAdvance() {
    if (busy || currentStepId === "fixed") return;
    setBusy(true);
    setErrorText(null);
    try {
      await advanceMutation({ token, from: currentStepId });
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
    <div className="pr-gutter py-12 md:py-20 bg-ink text-paper flex-1">
      <div className="max-w-3xl">
        <p className="m-0 text-[14px] uppercase tracking-[0.06em] text-paper/75">
          This is what the office sees.
        </p>

        <h1 className="pr-heading text-[56px] md:text-[88px] mt-4 mb-0 text-paper">
          {currentStep.label}
        </h1>

        {errorText && (
          <p role="alert" className="mt-6 mb-0 font-medium text-paper">
            {errorText}
          </p>
        )}

        <div className="mt-8">
          {currentStepId === "fixed" ? (
            <p className="m-0 text-[18px] font-medium text-paper">
              Nothing left to do.
            </p>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={handleAdvance}
              className="min-h-[48px] px-6 bg-paper text-ink border-2 border-paper font-medium text-[16px] cursor-pointer hover:bg-ink hover:text-paper transition-colors disabled:opacity-40"
            >
              {NEXT_LABEL[currentStepId]}
            </button>
          )}
        </div>

        <dl className="mt-10 border-t-2 border-paper/30 m-0">
          <div className="py-4 border-b-2 border-paper/30 grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-6">
            <dt className="text-[15px] text-paper/75">Reference</dt>
            <dd className="m-0 font-medium pr-tabular">{repair.reference}</dd>
          </div>
          <div className="py-4 border-b-2 border-paper/30 grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-6">
            <dt className="text-[15px] text-paper/75">Home</dt>
            <dd className="m-0 font-medium pr-tabular">{repair.home}</dd>
          </div>
          <div className="py-4 border-b-2 border-paper/30 grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-6">
            <dt className="text-[15px] text-paper/75">Problem</dt>
            <dd className="m-0 font-medium">{problemLabel}</dd>
          </div>
          <div className="py-4 border-b-2 border-paper/30 grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-6">
            <dt className="text-[15px] text-paper/75">Reported by</dt>
            <dd className="m-0 font-medium">{repair.person}</dd>
          </div>
        </dl>

        <div className="mt-10">
          <h2 className="pr-heading text-[24px] m-0 text-paper">History</h2>
          <ul className="mt-4 border-t-2 border-paper/30 list-none m-0 p-0">
            {repair.history.map((item) => {
              const s = STEPS.find((st) => st.id === item.step);
              return (
                <li
                  key={item.step}
                  className="py-3 border-b-2 border-paper/30 flex items-baseline justify-between gap-4"
                >
                  <span className="font-medium">{s?.label ?? item.step}</span>
                  <span className="text-[15px] text-paper/75 pr-tabular">
                    {formatMoment(item.at)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function RepairOffice({ token }: { token: string }) {
  return (
    <PennardConvex>
      <RepairOfficeInner token={token} />
    </PennardConvex>
  );
}
