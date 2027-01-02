"use client";

import { useMutation } from "convex/react";
import { useRouter } from "@/concept-sites/pennard-row/lib/nav";
import { useEffect, useRef, useState } from "react";
import { PennardConvex } from "@/concept-sites/pennard-row/components/PennardConvex";
import { createToken, failureCode, pennard } from "@/concept-sites/pennard-row/lib/backend";
import { PROBLEMS, TENANTS, URGENCY } from "@/concept-sites/pennard-row/lib/pennard";
import type { Person } from "@/concept-sites/pennard-row/lib/people";

const ROOMS = ["Kitchen", "Bathroom", "Heating", "Front door"] as const;

function RepairFormInner() {
  const router = useRouter();
  const reportMutation = useMutation(pennard.report);

  const [person, setPerson] = useState<Person | null>(null);
  const [problemId, setProblemId] = useState<string | null>(null);
  const [urgency, setUrgency] = useState<"today" | "week" | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const q2Ref = useRef<HTMLHeadingElement | null>(null);
  const q3Ref = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    if (person && !problemId) {
      q2Ref.current?.focus();
      q2Ref.current?.scrollIntoView({ block: "nearest" });
    }
  }, [person, problemId]);

  useEffect(() => {
    if (problemId && !urgency) {
      q3Ref.current?.focus();
      q3Ref.current?.scrollIntoView({ block: "nearest" });
    }
  }, [problemId, urgency]);

  function pickPerson(p: Person) {
    setPerson(p);
    setToken(createToken());
    setErrorText(null);
  }

  function pickProblem(id: string) {
    setProblemId(id);
    setToken(createToken());
    setErrorText(null);
  }

  function pickUrgency(u: "today" | "week") {
    setUrgency(u);
    setToken(createToken());
    setErrorText(null);
  }

  async function handleSubmit() {
    if (submitting || !person || !problemId || !urgency) return;
    const activeToken = token ?? createToken();
    if (!token) setToken(activeToken);

    setSubmitting(true);
    setErrorText(null);

    try {
      await reportMutation({
        token: activeToken,
        person,
        problem: problemId,
        urgency,
      });
      router.replace(`/repair/${activeToken}`);
    } catch (err) {
      setSubmitting(false);
      const code = failureCode(err);
      if (code === "rate_limited") {
        setErrorText("Too many tries in the last hour. Try again later.");
      } else {
        setErrorText("That didn't work. Try again.");
      }
    }
  }

  return (
    <div className="pr-gutter py-12 md:py-20 bg-paper text-ink flex-1">
      <div className="max-w-2xl flex flex-col gap-12">
        {/* 1. Who are you? */}
        <section aria-labelledby="repair-q1">
          <h1 id="repair-q1" className="pr-heading text-[40px] md:text-[60px] m-0">
            Who are you?
          </h1>
          <p className="mt-3 mb-0 text-[16px] text-ink/80">
            These are sample people, so there&apos;s nothing to type.
          </p>

          <ul className="mt-6 border-t-2 border-ink list-none m-0 p-0">
            {TENANTS.map((t) => {
              const active = person === t.person;
              return (
                <li key={t.person} className="border-b-2 border-ink">
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => pickPerson(t.person)}
                    className={`w-full min-h-[56px] px-4 py-3.5 text-left border-0 cursor-pointer flex items-baseline justify-between gap-4 transition-colors ${
                      active
                        ? "bg-ink text-paper"
                        : "bg-paper text-ink hover:bg-ink/[0.05]"
                    }`}
                  >
                    <span className="font-medium text-[18px]">
                      {t.person}, {t.home}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* 2. What's wrong? */}
        {person && (
          <section aria-labelledby="repair-q2" className="pt-4 border-t-2 border-ink">
            <h2
              id="repair-q2"
              ref={q2Ref}
              tabIndex={-1}
              className="pr-heading text-[36px] md:text-[52px] m-0"
            >
              What&apos;s wrong?
            </h2>

            <div className="mt-6 flex flex-col gap-6">
              {ROOMS.map((room) => {
                const items = PROBLEMS.filter((p) => p.room === room);
                return (
                  <div key={room}>
                    <h3 className="text-[14px] font-medium uppercase tracking-[0.06em] text-ink/75 m-0 mb-2">
                      {room}
                    </h3>
                    <ul className="border-t-2 border-ink list-none m-0 p-0">
                      {items.map((prob) => {
                        const active = problemId === prob.id;
                        return (
                          <li key={prob.id} className="border-b-2 border-ink">
                            <button
                              type="button"
                              aria-pressed={active}
                              onClick={() => pickProblem(prob.id)}
                              className={`w-full min-h-[52px] px-4 py-3 text-left border-0 cursor-pointer text-[17px] font-medium transition-colors ${
                                active
                                  ? "bg-ink text-paper"
                                  : "bg-paper text-ink hover:bg-ink/[0.05]"
                              }`}
                            >
                              {prob.label}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. How soon? */}
        {person && problemId && (
          <section aria-labelledby="repair-q3" className="pt-4 border-t-2 border-ink">
            <h2
              id="repair-q3"
              ref={q3Ref}
              tabIndex={-1}
              className="pr-heading text-[36px] md:text-[52px] m-0"
            >
              How soon?
            </h2>

            <ul className="mt-6 border-t-2 border-ink list-none m-0 p-0">
              {URGENCY.map((u) => {
                const active = urgency === u.id;
                return (
                  <li key={u.id} className="border-b-2 border-ink">
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => pickUrgency(u.id)}
                      className={`w-full min-h-[56px] px-4 py-3.5 text-left border-0 cursor-pointer text-[18px] font-medium transition-colors ${
                        active
                          ? "bg-ink text-paper"
                          : "bg-paper text-ink hover:bg-ink/[0.05]"
                      }`}
                    >
                      {u.label}
                    </button>
                  </li>
                );
              })}
            </ul>

            {errorText && (
              <p role="alert" className="mt-6 mb-0 font-medium text-ink">
                {errorText}
              </p>
            )}

            <div className="mt-8">
              <button
                type="button"
                disabled={!urgency || submitting}
                onClick={handleSubmit}
                className="pr-btn-ink disabled:opacity-40 disabled:cursor-default"
              >
                {submitting ? "Sending…" : "Report it"}
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export function RepairForm() {
  return (
    <PennardConvex>
      <RepairFormInner />
    </PennardConvex>
  );
}
