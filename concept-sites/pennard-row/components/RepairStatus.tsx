"use client";

import { useQuery } from "convex/react";
import { Link } from "@/concept-sites/pennard-row/lib/nav";
import { useEffect, useRef, useState } from "react";
import { PennardConvex } from "@/concept-sites/pennard-row/components/PennardConvex";
import { pennard } from "@/concept-sites/pennard-row/lib/backend";
import { PROBLEMS, STEPS } from "@/concept-sites/pennard-row/lib/pennard";
import { formatMoment } from "@/concept-sites/pennard-row/lib/time";

function RepairStatusInner({ token }: { token: string }) {
  const repair = useQuery(pennard.get, { token });
  const [timedOut, setTimedOut] = useState(false);
  const statusRef = useRef<HTMLDivElement | null>(null);
  const prevStepRef = useRef<string | null>(null);

  const waiting = repair === undefined;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setTimedOut(true), 8000);
    return () => clearTimeout(timer);
  }, [waiting]);

  const currentEntry = repair?.history[repair.history.length - 1];
  const currentStepId = currentEntry?.step ?? null;

  useEffect(() => {
    if (!currentStepId) return;
    if (prevStepRef.current !== null && prevStepRef.current !== currentStepId) {
      const stepObj = STEPS.find((s) => s.id === currentStepId);
      if (stepObj && statusRef.current) {
        statusRef.current.textContent = `${stepObj.label}. ${stepObj.line}`;
      }
    }
    prevStepRef.current = currentStepId;
  }, [currentStepId]);

  if (timedOut && waiting) {
    return (
      <div className="pr-gutter py-16 md:py-24 bg-paper text-ink flex-1">
        <h1 className="pr-heading text-[40px] md:text-[64px] m-0">
          We couldn&apos;t load this. Try again.
        </h1>
        <div className="mt-8">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="pr-btn-ink"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (repair === undefined) {
    return (
      <div className="pr-gutter py-16 bg-paper text-ink flex-1" aria-busy="true">
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (repair === null) {
    return (
      <div className="pr-gutter py-16 md:py-24 bg-paper text-ink flex-1">
        <h1 className="pr-heading text-[40px] md:text-[64px] m-0">
          We couldn&apos;t find that repair.
        </h1>
        <div className="mt-8">
          <Link href="/repair" className="pr-btn-ink">
            Report a repair
          </Link>
        </div>
      </div>
    );
  }

  const currentIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.id === currentStepId)
  );
  const currentStep = STEPS[currentIdx];
  const problemLabel =
    PROBLEMS.find((p) => p.id === repair.problem)?.label ?? repair.problem;

  return (
    <div className="pr-gutter py-12 md:py-20 bg-paper text-ink flex-1">
      <div className="max-w-3xl">
        <h1 className="pr-heading text-[56px] md:text-[96px] m-0 text-lit">
          {currentStep.label}
        </h1>
        <p className="mt-4 mb-0 text-[20px] text-ink">{currentStep.line}</p>

        <div ref={statusRef} role="status" aria-live="polite" className="sr-only" />

        {/* Four windows in a row, drawn in SVG with 2px pen lines */}
        <div className="mt-10 grid grid-cols-4 gap-3 sm:gap-5">
          {STEPS.map((step, i) => {
            const historyItem = repair.history.find((h) => h.step === step.id);
            const lit = i <= currentIdx;
            return (
              <div key={step.id} className="flex flex-col gap-2">
                <svg
                  viewBox="0 0 80 104"
                  aria-hidden="true"
                  className="w-full h-auto block"
                >
                  {/* Window frame */}
                  <rect
                    x="2"
                    y="2"
                    width="76"
                    height="92"
                    fill={lit ? "#E4572E" : "#D4DAD5"}
                    className="transition-[fill] duration-700 motion-reduce:transition-none"
                    stroke="#1C2420"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                  {/* Mullions */}
                  <line
                    x1="40"
                    y1="2"
                    x2="40"
                    y2="94"
                    stroke="#1C2420"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                  <line
                    x1="2"
                    y1="48"
                    x2="78"
                    y2="48"
                    stroke="#1C2420"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                  {/* Sill */}
                  <rect
                    x="0"
                    y="94"
                    width="80"
                    height="8"
                    fill="#F3F5F0"
                    stroke="#1C2420"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <div className="text-[14px] font-medium text-ink">
                  {step.label}
                </div>
                {historyItem && (
                  <div className="text-[13px] text-ink/75 pr-tabular">
                    {formatMoment(historyItem.at)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <dl className="mt-12 border-t-2 border-ink m-0">
          <div className="py-4 border-b-2 border-ink grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-6">
            <dt className="text-[15px] text-ink/75">Reference</dt>
            <dd className="m-0 font-medium pr-tabular">{repair.reference}</dd>
          </div>
          <div className="py-4 border-b-2 border-ink grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-6">
            <dt className="text-[15px] text-ink/75">Home</dt>
            <dd className="m-0 font-medium pr-tabular">{repair.home}</dd>
          </div>
          <div className="py-4 border-b-2 border-ink grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-6">
            <dt className="text-[15px] text-ink/75">Problem</dt>
            <dd className="m-0 font-medium">{problemLabel}</dd>
          </div>
          <div className="py-4 border-b-2 border-ink grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-6">
            <dt className="text-[15px] text-ink/75">Reported by</dt>
            <dd className="m-0 font-medium">{repair.person}</dd>
          </div>
        </dl>

        <p className="mt-8 mb-0 text-[16px] text-ink">
          Keep this page&apos;s link. It&apos;s the only way back to your
          repair.
        </p>

        <div className="mt-10 pt-6 border-t-2 border-ink/20">
          <Link
            href={`/repair/${token}/office`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[15px] text-ink/80 underline underline-offset-4 hover:text-ink min-h-[48px] inline-flex items-center"
          >
            See the office&apos;s side
          </Link>
        </div>
      </div>
    </div>
  );
}

export function RepairStatus({ token }: { token: string }) {
  return (
    <PennardConvex>
      <RepairStatusInner token={token} />
    </PennardConvex>
  );
}
