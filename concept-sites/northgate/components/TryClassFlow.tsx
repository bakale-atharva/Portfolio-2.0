"use client";

import { useMutation, useQuery } from "convex/react";
import { Link } from "@/concept-sites/northgate/lib/nav";
import { useRouter } from "@/concept-sites/northgate/lib/nav";
import { useEffect, useState } from "react";
import { NorthgateConvex } from "@/concept-sites/northgate/components/NorthgateConvex";
import { useClock } from "@/concept-sites/northgate/hooks/useClock";
import { createToken, failureCode, northgate } from "@/concept-sites/northgate/lib/backend";
import { canTry, CLASSES } from "@/concept-sites/northgate/lib/northgate";
import { PEOPLE, type Person } from "@/concept-sites/northgate/lib/people";
import { formatDay, formatMinutes, isDay, momentOf, weekdayOf } from "@/concept-sites/northgate/lib/time";

function TryClassInner({
  classId,
  day,
}: {
  classId?: string;
  day?: string;
}) {
  const router = useRouter();
  const now = useClock();

  const gymClass = classId ? CLASSES.find((c) => c.id === classId) : undefined;
  const validDay = day && isDay(day) ? day : undefined;
  const validClass =
    gymClass &&
    canTry(gymClass) &&
    validDay &&
    weekdayOf(validDay) === gymClass.weekday
      ? gymClass
      : undefined;

  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [pickAnotherError, setPickAnotherError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  const liveWeek = useQuery(
    northgate.week,
    validClass && validDay ? { from: validDay } : "skip"
  );
  const bookMutation = useMutation(northgate.book);

  const waiting = Boolean(validClass && validDay) && liveWeek === undefined;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setTimedOut(true), 8000);
    return () => clearTimeout(timer);
  }, [waiting]);

  if (!validClass || !validDay) {
    return (
      <div className="ng-gutter py-16 md:py-24 bg-chalk text-black flex-1">
        <h1 className="ng-display text-[48px] md:text-[72px] m-0">
          WE COULDN&apos;T FIND THAT CLASS.
        </h1>
        <div className="mt-8">
          <Link href="/#week" className="ng-btn-black">
            SEE THE WEEK
          </Link>
        </div>
      </div>
    );
  }

  if (timedOut && waiting) {
    return (
      <div className="ng-gutter py-16 md:py-24 bg-chalk text-black flex-1">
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

  const liveDay = liveWeek?.find((d) => d.day === validDay);
  const liveClass = liveDay?.classes.find((c) => c.id === validClass.id);
  // Unknown until the live week arrives, so no number is shown before then
  const left = liveClass?.left;
  const isFull = left !== undefined && left <= 0;
  const startsAt = liveClass?.startsAt ?? momentOf(validDay, validClass.start);
  const started = startsAt <= now;
  const isLow = left !== undefined && !isFull && left <= 3;

  function choosePerson(person: Person) {
    setSelectedPerson(person);
    setToken(createToken());
    setErrorText(null);
  }

  async function handleBook() {
    if (submitting || !selectedPerson || !validClass || !validDay) return;
    const activeToken = token ?? createToken();
    if (!token) setToken(activeToken);

    setSubmitting(true);
    setErrorText(null);

    try {
      await bookMutation({
        token: activeToken,
        classId: validClass.id,
        day: validDay,
        person: selectedPerson,
      });
      router.replace(`/trial/${activeToken}`);
    } catch (err) {
      setSubmitting(false);
      const code = failureCode(err);
      if (code === "class_full") {
        setPickAnotherError("Someone just took the last place.");
      } else if (code === "class_started") {
        setPickAnotherError("That class has started.");
      } else if (code === "rate_limited") {
        setErrorText("Too many tries in the last hour. Try again later.");
      } else {
        setErrorText("That didn't work. Try again.");
      }
    }
  }

  return (
    <div className="flex-1 flex flex-col lg:flex-row bg-chalk text-black">
      {/* Left half: huge class block */}
      <aside
        className={`w-full lg:w-1/2 p-8 md:p-12 lg:p-16 border-b-[3px] lg:border-b-0 lg:border-r-[3px] border-black flex flex-col justify-between min-h-[340px] ${
          isLow ? "bg-yellow text-black" : "bg-blue text-chalk"
        }`}
      >
        <div className="flex items-baseline justify-between gap-4">
          <span className="ng-display text-[28px] md:text-[36px] ng-tabular">
            {formatDay(validDay, { weekday: "long", month: "short", day: "numeric" })}
          </span>
          <span className="ng-display text-[28px] md:text-[36px] ng-tabular">
            {formatMinutes(validClass.start)}
          </span>
        </div>

        <div className="my-10">
          <div className="ng-display text-[64px] md:text-[96px] leading-[0.86]">
            {validClass.name}
          </div>
          <p className="mt-4 mb-0 text-[20px] font-medium">
            {validClass.coach} · {validClass.minutes} min
          </p>
        </div>

        <div className="ng-display text-[32px] md:text-[42px] ng-tabular">
          {left === undefined ? (
            "\u00a0"
          ) : isFull ? (
            "FULL"
          ) : (
            <span key={left} className="ng-count-flip">
              {left} LEFT
            </span>
          )}
        </div>
      </aside>

      {/* Right half: Who's coming? */}
      <section className="w-full lg:w-1/2 p-8 md:p-12 lg:p-16 flex flex-col justify-center">
        {pickAnotherError || isFull || started ? (
          <div>
            <h1 className="ng-display text-[48px] md:text-[64px] m-0">
              {pickAnotherError ??
                (started
                  ? "That class has started."
                  : "Someone just took the last place.")}
            </h1>
            <div className="mt-8">
              <Link href="/#week" className="ng-btn-black">
                PICK ANOTHER
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <h1 className="ng-display text-[56px] md:text-[80px] m-0">
              WHO&apos;S COMING?
            </h1>
            <p className="mt-4 mb-0 text-[18px]">
              These are sample people, so there&apos;s nothing to type.
            </p>

            {errorText && (
              <p role="alert" className="mt-6 mb-0 font-medium text-black">
                {errorText}
              </p>
            )}

            <ul className="mt-8 border-t-[3px] border-black list-none m-0 p-0">
              {PEOPLE.map((person) => {
                const active = selectedPerson === person;
                return (
                  <li key={person} className="border-b-[3px] border-black">
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => choosePerson(person)}
                      className={`w-full min-h-[64px] px-5 py-4 text-left border-0 cursor-pointer ng-display text-[32px] md:text-[40px] transition-colors ${
                        active
                          ? "bg-yellow text-black"
                          : "bg-chalk text-black hover:bg-black/5"
                      }`}
                    >
                      {person}
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-8">
              <button
                type="button"
                disabled={!selectedPerson || submitting}
                onClick={handleBook}
                className="ng-btn-black disabled:opacity-40 disabled:cursor-default"
              >
                {submitting ? "BOOKING…" : "BOOK IT"}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export function TryClassFlow({
  classId,
  day,
}: {
  classId?: string;
  day?: string;
}) {
  return (
    <NorthgateConvex>
      <TryClassInner classId={classId} day={day} />
    </NorthgateConvex>
  );
}
