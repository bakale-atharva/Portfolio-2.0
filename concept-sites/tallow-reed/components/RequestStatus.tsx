"use client";

import { useMutation, useQuery } from "convex/react";
import { Link } from "@/concept-sites/tallow-reed/lib/nav";
import { useEffect, useRef, useState } from "react";
import { ReedConvex } from "@/concept-sites/tallow-reed/components/ReedConvex";
import { failureCode, reed } from "@/concept-sites/tallow-reed/lib/backend";
import { DOCS, type DocId } from "@/concept-sites/tallow-reed/lib/reed";
import { formatMoment } from "@/concept-sites/tallow-reed/lib/time";

function RequestStatusInner({ token }: { token: string }) {
  const req = useQuery(reed.get, { token });
  const setDocMutation = useMutation(reed.setDoc);
  const [optimistic, setOptimistic] = useState<Record<string, number | null>>(
    {}
  );
  const [errorText, setErrorText] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const listRef = useRef<HTMLUListElement | null>(null);

  const waiting = req === undefined;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setTimedOut(true), 8000);
    return () => clearTimeout(timer);
  }, [waiting]);

  if (timedOut && waiting) {
    return (
      <div className="tr-gutter py-16 bg-white text-ink flex-1">
        <h1 className="tr-heading text-[36px] md:text-[56px] m-0">
          We couldn&apos;t load this. Try again.
        </h1>
        <div className="mt-8">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="tr-btn-blue"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (req === undefined) {
    return (
      <div className="tr-gutter py-16 bg-white text-ink flex-1" aria-busy="true">
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (req === null) {
    return (
      <div className="tr-gutter py-16 md:py-24 bg-white text-ink flex-1">
        <h1 className="tr-heading text-[40px] md:text-[64px] m-0">
          We couldn&apos;t find that request.
        </h1>
        <div className="mt-8">
          <Link href="/checklist" className="tr-btn-blue">
            Start a checklist
          </Link>
        </div>
      </div>
    );
  }

  const effectiveDocs = req.docs.map((d) => ({
    ...d,
    sentAt: d.id in optimistic ? optimistic[d.id] : d.sentAt,
  }));
  const missingCount = effectiveDocs.filter((d) => d.sentAt === null).length;

  let statusHeading = "";
  let statusLine = "";
  if (req.status === "waiting") {
    if (missingCount > 0) {
      statusHeading = `We're missing ${missingCount}.`;
      statusLine = "Attach a sample for each one. Nothing is uploaded.";
    } else {
      statusHeading = "We have everything.";
      statusLine = "We'll start soon.";
    }
  } else if (req.status === "reviewing") {
    statusHeading = "We're reading it.";
    statusLine = "You don't need to do anything.";
  } else {
    statusHeading = "It's ready.";
    statusLine = "Come in, or we'll call you.";
  }

  async function toggleDoc(id: DocId, sent: boolean) {
    setErrorText(null);
    setOptimistic((prev) => ({
      ...prev,
      [id]: sent ? Date.now() : null,
    }));
    // The pressed button is replaced by another, so keep the keyboard there
    requestAnimationFrame(() =>
      listRef.current
        ?.querySelector<HTMLButtonElement>(`[data-doc="${id}"] button`)
        ?.focus()
    );
    try {
      await setDocMutation({ token, id, sent });
      setOptimistic((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
    } catch (err) {
      setOptimistic((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      const code = failureCode(err);
      if (code === "rate_limited") {
        setErrorText("Too many tries in the last hour. Try again later.");
      } else {
        setErrorText("That didn't work. Try again.");
      }
    }
  }

  const canEditDocs = req.status === "waiting";

  return (
    <div className="tr-gutter py-12 md:py-20 bg-white text-ink flex-1">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-ink items-end">
        <div className="lg:col-span-5">
          <div className="tr-heading tr-tabular text-[48px] md:text-[72px] text-ink">
            {req.reference}
          </div>
        </div>
        <div className="lg:col-span-7">
          <h1 className="tr-heading text-[36px] md:text-[56px] m-0 text-ink">
            {statusHeading}
          </h1>
          <p className="mt-3 mb-0 text-[18px] text-ink">{statusLine}</p>
        </div>
      </div>

      {errorText && (
        <p role="alert" className="mt-6 mb-0 font-semibold text-ink">
          {errorText}
        </p>
      )}

      <ul ref={listRef} className="list-none m-0 p-0">
        {effectiveDocs.map((item, idx) => {
          const docMeta = DOCS.find((d) => d.id === item.id);
          const isSent = item.sentAt !== null;
          return (
            <li
              key={item.id}
              data-doc={item.id}
              className="py-5 border-b border-ink grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
            >
              <div className="md:col-span-1 tr-tabular font-semibold text-[16px] text-ink/70">
                {idx + 1}
              </div>
              <div className="md:col-span-6">
                <div className="font-extrabold text-[20px] text-ink">
                  {docMeta?.name ?? item.id}
                </div>
                <p className="mt-1 mb-0 text-[15px] text-ink/80">
                  {docMeta?.why ?? ""}
                </p>
              </div>
              <div className="md:col-span-5 flex flex-wrap items-center justify-between md:justify-end gap-4">
                {isSent ? (
                  <div className="flex items-center gap-3">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                      className="shrink-0"
                    >
                      <path
                        d="M3 10.5L7.5 15L17 5"
                        fill="none"
                        stroke="#2438D6"
                        strokeWidth="2.5"
                        className="tr-tick-path"
                      />
                    </svg>
                    <span className="text-[15px] font-semibold text-ink tr-tabular">
                      Received · {formatMoment(item.sentAt!)}
                    </span>
                    {canEditDocs && (
                      <button
                        type="button"
                        onClick={() => toggleDoc(item.id, false)}
                        className="min-h-[48px] px-3 text-[15px] font-semibold underline underline-offset-4 bg-transparent border-0 text-ink hover:text-blue cursor-pointer"
                      >
                        Take it back
                      </button>
                    )}
                  </div>
                ) : (
                  canEditDocs && (
                    <button
                      type="button"
                      onClick={() => toggleDoc(item.id, true)}
                      className="min-h-[48px] px-5 bg-white text-ink border border-ink font-semibold text-[15px] cursor-pointer hover:bg-blue hover:text-white hover:border-blue transition-colors"
                    >
                      Attach a sample
                    </button>
                  )
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-8 mb-0 text-[16px] text-ink">
        Keep this page&apos;s link. It&apos;s the only way back to your request.
      </p>

      <div className="mt-10 pt-6 border-t border-ink/20">
        <Link
          href={`/request/${token}/firm`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[15px] text-ink/80 underline underline-offset-4 hover:text-ink min-h-[48px] inline-flex items-center"
        >
          See the firm&apos;s side
        </Link>
      </div>
    </div>
  );
}

export function RequestStatus({ token }: { token: string }) {
  return (
    <ReedConvex>
      <RequestStatusInner token={token} />
    </ReedConvex>
  );
}
