"use client";

import { Link } from "@/concept-sites/tallow-reed/lib/nav";
import { useCallback, useRef, useState } from "react";
import { Papers } from "@/concept-sites/tallow-reed/components/Papers";
import { useStill } from "@/concept-sites/tallow-reed/hooks/useStill";

interface StackAnchor {
  name: string;
  x: number;
  y: number;
  width: number;
}

const STEPS_INFO = [
  {
    num: "1",
    heading: "Answer three questions.",
    body: "No account, and no names typed in.",
  },
  {
    num: "2",
    heading: "Send what's on your list.",
    body: "Nothing else. If we need more, we'll ask.",
  },
  {
    num: "3",
    heading: "See where it is.",
    body: "One page shows what we have and what happens next.",
  },
] as const;

export default function HomePage() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const startWordsRef = useRef<HTMLDivElement | null>(null);
  const endWordsRef = useRef<HTMLDivElement | null>(null);
  const anchorsWrapRef = useRef<HTMLDivElement | null>(null);
  const [anchors, setAnchors] = useState<StackAnchor[]>([]);
  const [failed, setFailed] = useState(false);
  const still = useStill();

  const getTarget = useCallback(() => {
    const sec = sectionRef.current;
    if (!sec) return 0;
    const rect = sec.getBoundingClientRect();
    const travel = Math.max(1, sec.offsetHeight - window.innerHeight);
    return Math.min(1, Math.max(0, -rect.top / travel));
  }, []);

  const onFrame = useCallback((p: number) => {
    const startEl = startWordsRef.current;
    if (startEl) {
      // Visible p 0..0.10, fades out 0.08..0.14
      const op = 1 - Math.min(1, Math.max(0, (p - 0.08) / 0.06));
      startEl.style.opacity = String(op);
      startEl.style.visibility = op > 0 ? "visible" : "hidden";
    }

    const endEl = endWordsRef.current;
    if (endEl) {
      // Fades in 0.88..0.94, visible 0.90..1
      const op = Math.min(1, Math.max(0, (p - 0.88) / 0.06));
      endEl.style.opacity = String(op);
      endEl.style.visibility = op > 0 ? "visible" : "hidden";
    }

    const wrap = anchorsWrapRef.current;
    if (wrap) {
      const op = Math.min(1, Math.max(0, (p - 0.92) / 0.06));
      wrap.style.opacity = String(op);
      wrap.style.visibility = op > 0 ? "visible" : "hidden";
    }
  }, []);

  const onAnchors = useCallback((list: StackAnchor[]) => {
    setAnchors(list);
  }, []);

  const onFail = useCallback(() => {
    setFailed(true);
  }, []);

  return (
    <div className="bg-white text-ink">
      {/* 1. Papers sorting stage */}
      {/* Without the scrolling papers, the opening words get their own block */}
      {(failed || still) && (
        <section aria-label="Opening" className="py-16 tr-gutter">
          <div>
            <h1 className="tr-heading text-[48px] md:text-[104px] m-0">
              Tax papers, sorted.
            </h1>
            <p className="mt-4 mb-0 text-[18px] max-w-[42ch]">
              Answer three questions. We&apos;ll tell you exactly what to
              bring.
            </p>
            <div className="mt-6">
              <Link href="/checklist" className="tr-btn-blue">
                Start my checklist
              </Link>
            </div>
          </div>
        </section>
      )}
      <section
        ref={sectionRef}
        aria-label="Sorted papers"
        className={
          failed ? "hidden" : still ? "relative h-[100svh]" : "relative h-[420svh]"
        }
      >
        {!failed && (
          <div className="sticky top-0 h-[100svh] overflow-hidden bg-white">
            <Papers
              getTarget={getTarget}
              onFrame={onFrame}
              onAnchors={onAnchors}
              onFail={onFail}
            />

            {/* p 0 to 0.10: Top left above the pile */}
            {!still && (
            <div
              ref={startWordsRef}
              className="relative z-10 tr-gutter pt-8 md:pt-12 pointer-events-auto"
            >
              <h1 className="tr-heading m-0 text-ink text-[clamp(48px,12vw,72px)] md:text-[clamp(56px,9vw,148px)] md:whitespace-nowrap">
                Tax papers,
                <br className="md:hidden" /> sorted.
              </h1>
              <p className="mt-3 mb-0 text-[17px] md:text-[18px] max-w-[38ch] text-ink">
                Answer three questions. We&apos;ll tell you exactly what to
                bring.
              </p>
              <div className="mt-5">
                <Link href="/checklist" className="tr-btn-blue">
                  Start my checklist
                </Link>
              </div>
            </div>
            )}

            {/* p 0.90 to 1: Centred above the eight stacks */}
            <div
              ref={endWordsRef}
              className={`absolute inset-x-0 top-6 md:top-10 z-10 tr-gutter flex flex-col items-center text-center ${
                still ? "" : "invisible opacity-0"
              }`}
            >
              <h2 className="tr-heading m-0 text-ink text-[clamp(32px,3.6vw,56px)]">
                Eight piles. You might need three.
              </h2>
              <div className="mt-4">
                <Link href="/checklist" className="tr-btn-blue">
                  Find out which
                </Link>
              </div>
            </div>

            {/* Stack links positioned with anchors() */}
            <div
              ref={anchorsWrapRef}
              className={`absolute inset-0 z-10 ${still ? "" : "invisible opacity-0"}`}
            >
              {anchors.map((a) => (
                <Link
                  key={a.name}
                  href="/checklist"
                  aria-label={a.name}
                  className="absolute block min-h-[48px] -translate-x-1/2 -translate-y-full"
                  style={{
                    left: `${a.x}px`,
                    top: `${a.y}px`,
                    width: `${Math.max(48, a.width)}px`,
                    height: `${Math.max(48, a.width * 1.25)}px`,
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. Below the papers */}
      <section
        aria-label="How it works"
        className="tr-gutter py-16 md:py-24 border-t border-ink bg-white"
      >
        <div className="border-t border-ink">
          {STEPS_INFO.map((item) => (
            <div
              key={item.num}
              className="py-8 border-b border-ink grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-baseline"
            >
              <div className="md:col-span-2 tr-heading tr-tabular text-[40px] md:text-[56px] text-ink">
                {item.num}
              </div>
              <div className="md:col-span-5 tr-heading text-[28px] md:text-[36px] text-ink">
                {item.heading}
              </div>
              <div className="md:col-span-5 text-[17px] text-ink">
                {item.body}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
