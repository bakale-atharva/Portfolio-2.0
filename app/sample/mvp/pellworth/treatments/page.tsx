"use client";

import { Link } from "@/concept-sites/pellworth/lib/nav";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bloom } from "@/concept-sites/pellworth/components/Bloom";
import { REST, roomAt } from "@/concept-sites/pellworth/lib/bloom/stage";
import { formatPrice, formatTime, TREATMENTS } from "@/concept-sites/pellworth/lib/treatments";

type SortMode = "default" | "shortest" | "fastest";

interface TravelAnim {
  fromG: number;
  toG: number;
  currentG: number;
  startTime: number;
  moving: boolean;
}

const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

export default function TreatmentsPage() {
  const [sort, setSort] = useState<SortMode>("default");
  const [isDesktop, setIsDesktop] = useState(false);
  const asideRef = useRef<HTMLElement | null>(null);

  const sortedTreatments = useMemo(() => {
    const list = [...TREATMENTS];
    if (sort === "shortest") {
      list.sort(
        (a, b) => a.minutes - b.minutes || a.recoveryMax - b.recoveryMax
      );
    } else if (sort === "fastest") {
      list.sort(
        (a, b) =>
          a.recoveryMax - b.recoveryMax ||
          a.recoveryMin - b.recoveryMin ||
          a.minutes - b.minutes
      );
    }
    return list;
  }, [sort]);

  const initialG = sortedTreatments[0].scene + REST[sortedTreatments[0].scene];
  const animRef = useRef<TravelAnim>({
    fromG: initialG,
    toG: initialG,
    currentG: initialG,
    startTime: 0,
    moving: false,
  });

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const selectScene = useCallback((nextScene: number) => {
    const nextG = nextScene + REST[nextScene];
    const st = animRef.current;
    if (Math.abs(st.toG - nextG) < 0.01) return;
    st.fromG = st.currentG;
    st.toG = nextG;
    st.startTime = performance.now();
    st.moving = true;
  }, []);

  const getTarget = useCallback(() => {
    const st = animRef.current;
    if (!st.moving) return st.currentG;
    const t = Math.min(1, Math.max(0, (performance.now() - st.startTime) / 900));
    const eased = easeInOut(t);
    st.currentG = st.fromG + (st.toG - st.fromG) * eased;
    if (t >= 1) {
      st.currentG = st.toG;
      st.moving = false;
    }
    return st.currentG;
  }, []);

  const onFrame = useCallback((g: number) => {
    const aside = asideRef.current;
    if (aside) {
      aside.style.backgroundColor = roomAt(g);
    }
  }, []);

  const getFlash = useCallback(() => 0, []);

  return (
    <div className="flex flex-col lg:flex-row">
      <div className="w-full lg:w-[58%] pw-gutter py-16 md:py-24">
        <h1 className="pw-page-heading m-0 text-ink">Six treatments.</h1>

        <div
          role="group"
          aria-label="Sort treatments"
          className="mt-8 flex flex-wrap gap-3"
        >
          <button
            type="button"
            aria-pressed={sort === "shortest"}
            onClick={() =>
              setSort((prev) => (prev === "shortest" ? "default" : "shortest"))
            }
            className={`min-h-[48px] px-6 text-[16px] font-medium border cursor-pointer transition-colors ${
              sort === "shortest"
                ? "bg-action text-ground border-action"
                : "bg-ground text-ink border-ink hover:border-action hover:text-action"
            }`}
          >
            Shortest visit
          </button>
          <button
            type="button"
            aria-pressed={sort === "fastest"}
            onClick={() =>
              setSort((prev) => (prev === "fastest" ? "default" : "fastest"))
            }
            className={`min-h-[48px] px-6 text-[16px] font-medium border cursor-pointer transition-colors ${
              sort === "fastest"
                ? "bg-action text-ground border-action"
                : "bg-ground text-ink border-ink hover:border-action hover:text-action"
            }`}
          >
            Fastest recovery
          </button>
        </div>

        <ul className="mt-12 border-t border-[var(--hairline)] list-none m-0 p-0">
          {sortedTreatments.map((treatment) => (
            <li
              key={treatment.slug}
              className="border-b border-[var(--hairline)]"
            >
              <Link
                href={`/treatments/${treatment.slug}`}
                onPointerEnter={() => selectScene(treatment.scene)}
                onFocus={() => selectScene(treatment.scene)}
                className="group block py-7 no-underline text-ink"
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-6">
                  <span className="pw-treatment-name group-hover:text-action transition-colors">
                    {treatment.name}
                  </span>
                  <span className="pw-tabular font-medium text-[18px] text-ink shrink-0">
                    {formatPrice(treatment.priceUsd)}
                  </span>
                </div>
                <p className="mt-2 mb-0 text-[16px] text-ink/80 pw-tabular">
                  {formatTime(treatment)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {isDesktop && (
        <aside
          ref={asideRef}
          aria-hidden="true"
          className="hidden lg:block lg:w-[42%] lg:sticky lg:top-0 lg:h-screen bg-[#0d1010] relative overflow-hidden"
        >
          <Bloom
            getTarget={getTarget}
            onFrame={onFrame}
            getFlash={getFlash}
            direct
          />
        </aside>
      )}
    </div>
  );
}
