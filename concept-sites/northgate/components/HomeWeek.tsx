"use client";

import { useQuery } from "convex/react";
import { Link } from "@/concept-sites/northgate/lib/nav";
import { useCallback, useEffect, useRef, useState } from "react";
import { Belt } from "@/concept-sites/northgate/components/Belt";
import { NorthgateConvex } from "@/concept-sites/northgate/components/NorthgateConvex";
import { useClock } from "@/concept-sites/northgate/hooks/useClock";
import { useStill } from "@/concept-sites/northgate/hooks/useStill";
import { northgate } from "@/concept-sites/northgate/lib/backend";
import { canTry, CLASSES, type GymClass, type Level } from "@/concept-sites/northgate/lib/northgate";
import {
  addDays,
  dayOf,
  formatDay,
  formatMinutes,
  momentOf,
} from "@/concept-sites/northgate/lib/time";

type LevelFilter = "everyone" | Level;
type TimeFilter = "any" | "morning" | "evening";

const LEVEL_OPTIONS: readonly { id: LevelFilter; label: string }[] = [
  { id: "everyone", label: "EVERYONE" },
  { id: "beginners", label: "BEGINNERS" },
  { id: "kids", label: "KIDS" },
  { id: "advanced", label: "ADVANCED" },
];

const TIME_OPTIONS: readonly { id: TimeFilter; label: string }[] = [
  { id: "any", label: "ANY TIME" },
  { id: "morning", label: "MORNING" },
  { id: "evening", label: "EVENING" },
];

function matchesFilters(
  cls: GymClass,
  level: LevelFilter,
  time: TimeFilter
): boolean {
  if (level === "beginners" && cls.level !== "beginners" && cls.level !== "all") {
    return false;
  }
  if (level === "kids" && cls.level !== "kids") return false;
  if (level === "advanced" && cls.level !== "advanced") return false;
  if (time === "morning" && cls.start >= 12 * 60) return false;
  if (time === "evening" && cls.start < 17 * 60) return false;
  return true;
}

function HomeContent() {
  const now = useClock();
  const today = dayOf(now);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(today, i));

  const [levelFilter, setLevelFilter] = useState<LevelFilter>("everyone");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("any");
  const [selectedDay, setSelectedDay] = useState<string>(today);
  const [retryKey, setRetryKey] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [beltFailed, setBeltFailed] = useState(false);
  const still = useStill();
  // Without the moving belt, the week gets a plain yellow strip of day names
  const plain = beltFailed || still;
  const landedRef = useRef(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const openSectionRef = useRef<HTMLElement | null>(null);
  const heroWordsRef = useRef<HTMLDivElement | null>(null);
  const beltNamesRef = useRef<HTMLDivElement | null>(null);
  const mobileBeltNamesRef = useRef<HTMLDivElement | null>(null);
  const weekRef = useRef<HTMLElement | null>(null);

  const liveWeek = useQuery(northgate.week, { from: today });
  const waiting = liveWeek === undefined;

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setTimedOut(true), 8000);
    return () => clearTimeout(timer);
  }, [waiting, retryKey]);

  const getTarget = useCallback(() => {
    const openEl = openSectionRef.current;
    if (!openEl) return 0;
    const rect = openEl.getBoundingClientRect();
    const travel = Math.max(1, openEl.offsetHeight - window.innerHeight);
    const scrolled = Math.min(1, Math.max(0, -rect.top / travel));
    // The knot is tied at 0.5, so any scroll starts undoing it from there
    return scrolled === 0 ? 0 : 0.5 + scrolled * 0.5;
  }, []);

  const onFrame = useCallback((p: number) => {
    const words = heroWordsRef.current;
    if (words) {
      // Slide off to the left as knot comes undone; gone by p = 0.62
      const t = Math.min(1, Math.max(0, (p - 0.5) / 0.12));
      words.style.transform = `translate3d(${-t * 55}vw, 0, 0)`;
      words.style.opacity = String(1 - t);
      words.style.pointerEvents = t > 0.5 ? "none" : "auto";
    }

    const beltNames = beltNamesRef.current;
    if (beltNames) {
      const showNames = Math.min(1, Math.max(0, (p - 0.88) / 0.1));
      beltNames.style.opacity = String(showNames);
      beltNames.style.pointerEvents = showNames > 0.5 ? "auto" : "none";
    }
    const mobileNames = mobileBeltNamesRef.current;
    if (mobileNames) {
      const showNames = Math.min(1, Math.max(0, (p - 0.88) / 0.1));
      mobileNames.style.opacity = String(showNames);
      mobileNames.style.pointerEvents = showNames > 0.5 ? "auto" : "none";
    }
  }, []);

  const onEdge = useCallback((edge: { top: number; bottom: number }) => {
    const wrap = wrapperRef.current;
    if (!wrap) return;
    wrap.style.setProperty("--belt-top", `${edge.top}px`);
    wrap.style.setProperty("--belt-bottom", `${edge.bottom}px`);
    if (!landedRef.current) {
      landedRef.current = true;
      if (window.location.hash === "#week") weekRef.current?.scrollIntoView();
    }
  }, []);

  const onFail = useCallback(() => {
    setBeltFailed(true);
  }, []);

  const anyMatchInWeek = weekDays.some((day) => {
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
    return CLASSES.some(
      (cls) => cls.weekday === weekday && matchesFilters(cls, levelFilter, timeFilter)
    );
  });

  function renderClassBlock(cls: GymClass, day: string) {
    const liveDay = liveWeek?.find((d) => d.day === day);
    const liveClass = liveDay?.classes.find((c) => c.id === cls.id);
    const startsAt = liveClass?.startsAt ?? momentOf(day, cls.start);
    // Unknown until the live week arrives, so no number is shown before then
    const left = liveClass?.left;

    const started = startsAt <= now;
    const isAdv = !canTry(cls);
    const isFull = left !== undefined && left <= 0;
    const matches = matchesFilters(cls, levelFilter, timeFilter);
    const isLow = !isAdv && left !== undefined && !isFull && left <= 3;

    const disabled = !matches || started || isAdv || isFull;
    const heightPx = Math.round(cls.minutes * 2.15);

    const statusLabel = isAdv
      ? "MEMBERS ONLY"
      : left === undefined
      ? "\u00a0"
      : isFull
      ? "FULL"
      : `${left} LEFT`;

    const cardClasses = `w-full p-3.5 border-[3px] flex flex-col justify-between text-left transition-opacity ${
      isLow && matches
        ? "bg-yellow text-black border-black"
        : "bg-blue text-chalk border-chalk"
    } ${!matches ? "opacity-20" : started ? "opacity-40" : ""}`;

    const inner = (
      <>
        <div className="flex items-baseline justify-between gap-2">
          <span className="ng-display text-[18px] ng-tabular">
            {formatMinutes(cls.start)}
          </span>
          <span className="text-[12px] uppercase tracking-[0.05em] opacity-80">
            {cls.minutes} min
          </span>
        </div>
        <div className="my-2">
          <div className="ng-display text-[28px] leading-[0.92]">
            {cls.name}
          </div>
          <div className="text-[14px] opacity-85 mt-0.5">{cls.coach}</div>
        </div>
        <div className="ng-display text-[16px] ng-tabular overflow-hidden">
          <span key={`${cls.id}-${left}`} className="ng-count-flip">
            {statusLabel}
          </span>
        </div>
      </>
    );

    if (disabled) {
      return (
        <div
          key={`${day}-${cls.id}`}
          aria-hidden={!matches ? "true" : undefined}
          className={`${cardClasses} cursor-default select-none`}
          style={{ minHeight: `${heightPx}px` }}
        >
          {inner}
        </div>
      );
    }

    return (
      <Link
        key={`${day}-${cls.id}`}
        href={`/try?class=${cls.id}&day=${day}`}
        className={`${cardClasses} no-underline hover:bg-yellow hover:text-black hover:border-black cursor-pointer`}
        style={{ minHeight: `${heightPx}px` }}
      >
        {inner}
      </Link>
    );
  }

  return (
    <div ref={wrapperRef} className="relative bg-blue text-chalk">
      {/* 1. Opening + Sticky Belt Stage */}
      <section
        ref={openSectionRef}
        aria-label="Opening"
        className={
          beltFailed
            ? "relative min-h-[85svh]"
            : still
            ? "relative h-[100svh]"
            : "relative h-[300svh]"
        }
      >
        <div
          className={
            beltFailed
              ? "relative min-h-[85svh] bg-blue"
              : "sticky top-0 h-[100svh] overflow-hidden bg-blue"
          }
        >
          {!beltFailed && (
            <Belt
              getTarget={getTarget}
              onFrame={onFrame}
              onEdge={onEdge}
              onFail={onFail}
            />
          )}

          {/* Opening words */}
          <div
            ref={heroWordsRef}
            className="relative z-10 h-full ng-gutter flex flex-col justify-end pb-[116px] md:pb-0 md:justify-start md:pt-[24svh] md:max-w-[46%] pointer-events-none"
          >
            <h1 className="ng-hero-heading m-0 text-chalk">
              YOUR FIRST
              <br />
              CLASS
              <br />
              IS FREE.
            </h1>
            <p className="mt-4 mb-0 text-[18px] text-chalk max-w-[32ch]">
              Pick a class. Turn up. We&apos;ll lend you a gi.
            </p>
            <div className="mt-5 pointer-events-auto">
              <a
                href="#week"
                onClick={(e) => {
                  const openEl = openSectionRef.current;
                  if (!openEl || plain) return;
                  e.preventDefault();
                  const top =
                    window.scrollY +
                    openEl.getBoundingClientRect().top +
                    (openEl.offsetHeight - window.innerHeight);
                  window.scrollTo({ top, behavior: "smooth" });
                }}
                className="ng-btn-yellow"
              >
                SEE THE WEEK
              </a>
            </div>
          </div>

          {/* Day names sitting on the flat yellow belt */}
          {!plain && (
            <div
              ref={beltNamesRef}
              className="hidden md:grid grid-cols-7 absolute left-0 right-0 z-20 ng-gutter items-center text-black opacity-0"
              style={{
                top: "var(--belt-top, 180px)",
                height:
                  "calc(var(--belt-bottom, 250px) - var(--belt-top, 180px))",
              }}
            >
              {weekDays.map((day) => (
                <div
                  key={day}
                  className="ng-display text-[22px] lg:text-[26px] px-2 ng-tabular"
                >
                  {formatDay(day, { weekday: "short" }).toUpperCase()}{" "}
                  {formatDay(day, { day: "numeric" })}
                </div>
              ))}
            </div>
          )}

          {/* Mobile day buttons sitting on the flat yellow belt */}
          {!plain && (
            <div
              ref={mobileBeltNamesRef}
              className="md:hidden grid grid-cols-7 absolute left-0 right-0 z-20 items-center px-2 opacity-0"
              style={{
                top: "var(--belt-top, 150px)",
                height:
                  "calc(var(--belt-bottom, 250px) - var(--belt-top, 150px))",
              }}
            >
              {weekDays.map((day) => {
                const active = selectedDay === day;
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedDay(day)}
                    className={`min-h-[48px] ng-display text-[17px] border-0 cursor-pointer ${
                      active
                        ? "bg-black text-yellow"
                        : "bg-transparent text-black"
                    }`}
                  >
                    {formatDay(day, { weekday: "short" }).toUpperCase()}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 2. The week timetable, hanging directly from belt edge().bottom */}
      <section
        id="week"
        ref={weekRef}
        aria-labelledby="week-heading"
        className="relative z-20 bg-blue text-chalk pb-20"
        style={
          plain
            ? undefined
            : {
                marginTop: "calc(var(--belt-bottom, 250px) - 100svh)",
                scrollMarginTop: "var(--belt-bottom, 250px)",
              }
        }
      >
        {/* Fallback yellow belt header when there's no moving belt */}
        {plain && (
          <div className="bg-yellow text-black border-y-[3px] border-black">
            <div className="hidden md:grid grid-cols-7 ng-gutter py-3">
              {weekDays.map((day) => (
                <div key={day} className="ng-display text-[22px] px-2 ng-tabular">
                  {formatDay(day, { weekday: "short" }).toUpperCase()}{" "}
                  {formatDay(day, { day: "numeric" })}
                </div>
              ))}
            </div>
            <div className="md:hidden grid grid-cols-7 px-2">
              {weekDays.map((day) => (
                <button
                  key={day}
                  type="button"
                  aria-pressed={selectedDay === day}
                  onClick={() => setSelectedDay(day)}
                  className={`min-h-[48px] ng-display text-[17px] border-0 cursor-pointer ${
                    selectedDay === day
                      ? "bg-black text-yellow"
                      : "bg-transparent text-black"
                  }`}
                >
                  {formatDay(day, { weekday: "short" }).toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="ng-gutter pt-6">
          <h2 id="week-heading" className="sr-only">
            The week
          </h2>

          {/* Mobile selected day heading */}
          <p className="md:hidden ng-display text-[28px] m-0 mb-4 text-yellow">
            {formatDay(selectedDay, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 pb-6 border-b-[3px] border-chalk">
            <div role="group" aria-label="Level" className="flex flex-wrap gap-2">
              {LEVEL_OPTIONS.map((opt) => {
                const pressed = levelFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setLevelFilter(opt.id)}
                    className={`min-h-[48px] px-4 ng-display text-[18px] border-[3px] cursor-pointer transition-colors ${
                      pressed
                        ? "bg-yellow text-black border-yellow"
                        : "bg-blue text-chalk border-chalk hover:border-yellow"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Time of day"
              className="flex flex-wrap gap-2 md:ml-4"
            >
              {TIME_OPTIONS.map((opt) => {
                const pressed = timeFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setTimeFilter(opt.id)}
                    className={`min-h-[48px] px-4 ng-display text-[18px] border-[3px] cursor-pointer transition-colors ${
                      pressed
                        ? "bg-yellow text-black border-yellow"
                        : "bg-blue text-chalk border-chalk hover:border-yellow"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {timedOut && waiting ? (
            <div className="py-12">
              <p className="ng-display text-[36px] m-0 text-chalk">
                We couldn&apos;t load this. Try again.
              </p>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setTimedOut(false);
                    setRetryKey((k) => k + 1);
                  }}
                  className="ng-btn-yellow"
                >
                  Try again
                </button>
              </div>
            </div>
          ) : !anyMatchInWeek ? (
            <div className="py-12">
              <p className="ng-display text-[40px] m-0 text-chalk">
                NOTHING LIKE THAT THIS WEEK.
              </p>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setLevelFilter("everyone");
                    setTimeFilter("any");
                  }}
                  className="ng-btn-yellow"
                >
                  SHOW EVERYTHING
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Desktop 7-column grid */}
              <div className="hidden md:grid grid-cols-7 border-b-[3px] border-chalk">
                {weekDays.map((day, idx) => {
                  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
                  const dayClasses = CLASSES.filter(
                    (c) => c.weekday === weekday
                  ).sort((a, b) => a.start - b.start);

                  return (
                    <div
                      key={day}
                      className={`p-2.5 flex flex-col gap-2.5 ${
                        idx < 6 ? "border-r-[3px] border-chalk" : ""
                      }`}
                    >
                      {dayClasses.map((cls) => renderClassBlock(cls, day))}
                    </div>
                  );
                })}
              </div>

              {/* Mobile single-day list */}
              <div className="md:hidden pt-4 flex flex-col gap-3">
                {CLASSES.filter(
                  (c) =>
                    c.weekday ===
                    new Date(`${selectedDay}T12:00:00Z`).getUTCDay()
                )
                  .sort((a, b) => a.start - b.start)
                  .map((cls) => renderClassBlock(cls, selectedDay))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* 3. Under the week */}
      <section
        aria-label="Before your first class"
        className="bg-chalk text-black border-t-[3px] border-black ng-gutter py-16 md:py-24"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
          <div className="border-t-[3px] border-black pt-4">
            <h2 className="ng-display text-[36px] md:text-[44px] m-0">
              WHAT TO WEAR
            </h2>
            <p className="mt-3 mb-0 text-[18px]">
              A T-shirt and shorts without zips. We&apos;ll lend you the gi.
            </p>
          </div>
          <div className="border-t-[3px] border-black pt-4">
            <h2 className="ng-display text-[36px] md:text-[44px] m-0">
              WHEN TO ARRIVE
            </h2>
            <p className="mt-3 mb-0 text-[18px]">
              Ten minutes early. Someone will meet you at the door.
            </p>
          </div>
          <div className="border-t-[3px] border-black pt-4">
            <h2 className="ng-display text-[36px] md:text-[44px] m-0">
              WHAT HAPPENS
            </h2>
            <p className="mt-3 mb-0 text-[18px]">
              You learn one thing, then try it with a partner. Stop whenever you
              like.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function HomeWeek() {
  return (
    <NorthgateConvex>
      <HomeContent />
    </NorthgateConvex>
  );
}
