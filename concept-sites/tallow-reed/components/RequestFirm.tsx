"use client";

import { useMutation, useQuery } from "convex/react";
import { Link } from "@/concept-sites/tallow-reed/lib/nav";
import { useEffect, useState } from "react";
import { ReedConvex } from "@/concept-sites/tallow-reed/components/ReedConvex";
import { failureCode, reed } from "@/concept-sites/tallow-reed/lib/backend";
import { DOCS, HAVE, PAID, WHO } from "@/concept-sites/tallow-reed/lib/reed";
import { formatMoment } from "@/concept-sites/tallow-reed/lib/time";

function RequestFirmInner({ token }: { token: string }) {
  const req = useQuery(reed.get, { token });
  const advanceMutation = useMutation(reed.advance);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  const waiting = req === undefined;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setTimedOut(true), 8000);
    return () => clearTimeout(timer);
  }, [waiting]);

  if (timedOut && waiting) {
    return (
      <div className="tr-gutter py-16 bg-ink text-white flex-1">
        <h1 className="tr-heading text-[36px] md:text-[56px] m-0">
          We couldn&apos;t load this. Try again.
        </h1>
        <div className="mt-8">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[48px] px-6 bg-white text-ink border border-white font-semibold cursor-pointer"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (req === undefined) {
    return (
      <div className="tr-gutter py-16 bg-ink text-white flex-1" aria-busy="true">
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (req === null) {
    return (
      <div className="tr-gutter py-16 bg-ink text-white flex-1">
        <h1 className="tr-heading text-[36px] md:text-[56px] m-0">
          We couldn&apos;t find that request.
        </h1>
        <div className="mt-8">
          <Link
            href="/checklist"
            className="min-h-[48px] px-6 bg-white text-ink border border-white font-semibold inline-flex items-center no-underline"
          >
            Start a checklist
          </Link>
        </div>
      </div>
    );
  }

  const missingCount = req.docs.filter((d) => d.sentAt === null).length;
  const whoLabel = WHO.find((w) => w.id === req.answers.who)?.label ?? req.answers.who;
  const paidLabel = PAID.find((p) => p.id === req.answers.paid)?.label ?? req.answers.paid;
  const haveLabel =
    req.answers.have.length === 0
      ? "None"
      : req.answers.have
          .map((id) => HAVE.find((h) => h.id === id)?.label ?? id)
          .join(", ");

  async function handleAdvance() {
    if (busy || req?.status === "ready") return;
    if (!req) return;
    setBusy(true);
    setErrorText(null);
    try {
      await advanceMutation({ token, from: req.status });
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
    <div className="tr-gutter py-12 md:py-20 bg-ink text-white flex-1">
      <div className="max-w-3xl">
        <p className="m-0 text-[15px] uppercase tracking-[0.06em] text-white/75">
          This is what the firm sees.
        </p>

        <h1 className="tr-heading tr-tabular text-[48px] md:text-[72px] mt-4 mb-0 text-white">
          {req.reference}
        </h1>

        {errorText && (
          <p role="alert" className="mt-6 mb-0 font-semibold text-white">
            {errorText}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-4">
          {req.status === "ready" ? (
            <p className="m-0 text-[18px] font-semibold text-white">
              Nothing left to do.
            </p>
          ) : req.status === "waiting" && missingCount > 0 ? (
            <>
              <button
                type="button"
                disabled
                className="min-h-[48px] px-6 bg-white/20 text-white border border-white/30 font-semibold text-[15px] cursor-default"
              >
                Start reading
              </button>
              <span className="text-[15px] text-white/80 tr-tabular">
                Waiting for {missingCount}{" "}
                {missingCount === 1 ? "document" : "documents"}.
              </span>
            </>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={handleAdvance}
              className="min-h-[48px] px-6 bg-white text-ink border border-white font-semibold text-[15px] cursor-pointer hover:bg-yellow hover:border-yellow transition-colors disabled:opacity-40"
            >
              {req.status === "waiting" ? "Start reading" : "It's ready"}
            </button>
          )}
        </div>

        <dl className="mt-8 border-t border-white/30 m-0">
          <div className="py-3.5 border-b border-white/30 grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-6">
            <dt className="text-[15px] text-white/75">Client</dt>
            <dd className="m-0 font-semibold">{req.person}</dd>
          </div>
          <div className="py-3.5 border-b border-white/30 grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-6">
            <dt className="text-[15px] text-white/75">Who&apos;s it for?</dt>
            <dd className="m-0 font-semibold">{whoLabel}</dd>
          </div>
          <div className="py-3.5 border-b border-white/30 grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-6">
            <dt className="text-[15px] text-white/75">Who paid you?</dt>
            <dd className="m-0 font-semibold">{paidLabel}</dd>
          </div>
          <div className="py-3.5 border-b border-white/30 grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-1 sm:gap-6">
            <dt className="text-[15px] text-white/75">Have</dt>
            <dd className="m-0 font-semibold">{haveLabel}</dd>
          </div>
        </dl>

        <ul className="mt-8 border-t border-white/30 list-none m-0 p-0">
          {req.docs.map((item) => {
            const docMeta = DOCS.find((d) => d.id === item.id);
            return (
              <li
                key={item.id}
                className="py-3.5 border-b border-white/30 flex items-baseline justify-between gap-4"
              >
                <span className="font-semibold">{docMeta?.name ?? item.id}</span>
                <span className="text-[15px] text-white/80 tr-tabular">
                  {item.sentAt !== null ? formatMoment(item.sentAt) : "Missing"}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export function RequestFirm({ token }: { token: string }) {
  return (
    <ReedConvex>
      <RequestFirmInner token={token} />
    </ReedConvex>
  );
}
