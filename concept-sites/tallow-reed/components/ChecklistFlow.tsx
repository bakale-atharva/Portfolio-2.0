"use client";

import { useMutation } from "convex/react";
import { useRouter } from "@/concept-sites/tallow-reed/lib/nav";
import { useEffect, useRef, useState } from "react";
import { ReedConvex } from "@/concept-sites/tallow-reed/components/ReedConvex";
import { createToken, failureCode, reed } from "@/concept-sites/tallow-reed/lib/backend";
import { PEOPLE, type Person } from "@/concept-sites/tallow-reed/lib/people";
import { DOCS, docsFor, HAVE, PAID, WHO, type Answers } from "@/concept-sites/tallow-reed/lib/reed";

type Step = "who" | "paid" | "have" | "person";

function ChecklistInner() {
  const router = useRouter();
  const createMutation = useMutation(reed.create);

  const [who, setWho] = useState<Answers["who"] | null>(null);
  const [paid, setPaid] = useState<Answers["paid"] | null>(null);
  const [haveDone, setHaveDone] = useState(false);
  const [have, setHave] = useState<Answers["have"]>([]);
  const [person, setPerson] = useState<Person | null>(null);
  const [editingStep, setEditingStep] = useState<Step | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const prevStepRef = useRef<Step | null>(null);

  const activeStep: Step =
    editingStep ??
    (!who ? "who" : !paid ? "paid" : !haveDone ? "have" : "person");

  useEffect(() => {
    if (prevStepRef.current !== null && prevStepRef.current !== activeStep) {
      headingRef.current?.focus();
      headingRef.current?.scrollIntoView({ block: "nearest" });
    }
    prevStepRef.current = activeStep;
  }, [activeStep]);

  const effectiveAnswers: Answers = {
    who: who ?? "me",
    paid: paid ?? "job",
    have,
  };
  const docIds = docsFor(effectiveAnswers);
  const activeDocs = DOCS.filter((d) => docIds.includes(d.id));

  function pickWho(id: Answers["who"]) {
    setWho(id);
    setEditingStep(null);
    setToken(createToken());
    setErrorText(null);
  }

  function pickPaid(id: Answers["paid"]) {
    setPaid(id);
    setEditingStep(null);
    setToken(createToken());
    setErrorText(null);
  }

  function toggleHave(id: Answers["have"][number]) {
    setHave((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setToken(createToken());
    setErrorText(null);
  }

  function finishHave() {
    setHaveDone(true);
    setEditingStep(null);
    setToken(createToken());
    setErrorText(null);
  }

  function pickPerson(p: Person) {
    setPerson(p);
    setToken(createToken());
    setErrorText(null);
  }

  async function handleSend() {
    if (submitting || !who || !paid || !person) return;
    const activeToken = token ?? createToken();
    if (!token) setToken(activeToken);

    setSubmitting(true);
    setErrorText(null);

    try {
      await createMutation({
        token: activeToken,
        person,
        answers: { who, paid, have },
      });
      router.replace(`/request/${activeToken}`);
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

  const finishedRows: { label: string; value: string; step: Step }[] = [];
  if (who && activeStep !== "who") {
    finishedRows.push({
      label: "Who's it for?",
      value: WHO.find((w) => w.id === who)?.label ?? who,
      step: "who",
    });
  }
  if (paid && activeStep !== "paid") {
    finishedRows.push({
      label: "Who paid you?",
      value: PAID.find((p) => p.id === paid)?.label ?? paid,
      step: "paid",
    });
  }
  if (haveDone && activeStep !== "have") {
    finishedRows.push({
      label: "Which of these do you have?",
      value:
        have.length === 0
          ? "None"
          : have
              .map((id) => HAVE.find((h) => h.id === id)?.label ?? id)
              .join(", "),
      step: "have",
    });
  }

  return (
    <div className="tr-gutter py-10 md:py-16 pb-24 lg:pb-16 bg-white text-ink flex-1">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-start">
        {/* Left: Questions */}
        <div className="lg:col-span-6 flex flex-col gap-8">
          {finishedRows.length > 0 && (
            <dl className="border-t border-ink m-0">
              {finishedRows.map((row) => (
                <div
                  key={row.step}
                  className="py-3.5 border-b border-ink grid grid-cols-[1fr_auto] items-baseline gap-4"
                >
                  <div>
                    <dt className="text-[15px] text-ink/70">{row.label}</dt>
                    <dd className="m-0 font-semibold text-[16px] text-ink">
                      {row.value}
                    </dd>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingStep(row.step)}
                    className="min-h-[48px] px-3 text-[15px] font-semibold underline underline-offset-4 bg-transparent border-0 text-ink hover:text-blue cursor-pointer"
                  >
                    Change
                  </button>
                </div>
              ))}
            </dl>
          )}

          {activeStep === "who" && (
            <section aria-labelledby="q-heading">
              <h1
                id="q-heading"
                ref={headingRef}
                tabIndex={-1}
                className="tr-heading text-[40px] md:text-[56px] m-0"
              >
                Who&apos;s it for?
              </h1>
              <ul className="mt-8 border-t border-ink list-none m-0 p-0">
                {WHO.map((opt) => (
                  <li key={opt.id} className="border-b border-ink">
                    <button
                      type="button"
                      aria-pressed={who === opt.id}
                      onClick={() => pickWho(opt.id)}
                      className={`w-full min-h-[56px] px-4 py-4 text-left border-0 cursor-pointer font-semibold text-[18px] transition-colors ${
                        who === opt.id
                          ? "bg-blue text-white"
                          : "bg-white text-ink hover:bg-ink/[0.04]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {activeStep === "paid" && (
            <section aria-labelledby="q-heading">
              <h1
                id="q-heading"
                ref={headingRef}
                tabIndex={-1}
                className="tr-heading text-[40px] md:text-[56px] m-0"
              >
                Who paid you?
              </h1>
              <ul className="mt-8 border-t border-ink list-none m-0 p-0">
                {PAID.map((opt) => (
                  <li key={opt.id} className="border-b border-ink">
                    <button
                      type="button"
                      aria-pressed={paid === opt.id}
                      onClick={() => pickPaid(opt.id)}
                      className={`w-full min-h-[56px] px-4 py-4 text-left border-0 cursor-pointer font-semibold text-[18px] transition-colors ${
                        paid === opt.id
                          ? "bg-blue text-white"
                          : "bg-white text-ink hover:bg-ink/[0.04]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {activeStep === "have" && (
            <section aria-labelledby="q-heading">
              <h1
                id="q-heading"
                ref={headingRef}
                tabIndex={-1}
                className="tr-heading text-[40px] md:text-[56px] m-0"
              >
                Which of these do you have?
              </h1>
              <ul className="mt-8 border-t border-ink list-none m-0 p-0">
                {HAVE.map((opt) => {
                  const checked = have.includes(opt.id);
                  return (
                    <li key={opt.id} className="border-b border-ink">
                      <label className="w-full min-h-[56px] px-4 py-4 flex items-center gap-4 cursor-pointer hover:bg-ink/[0.04]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleHave(opt.id)}
                          className="w-5 h-5 accent-blue cursor-pointer shrink-0"
                        />
                        <span className="font-semibold text-[18px] text-ink">
                          {opt.label}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-8">
                <button
                  type="button"
                  onClick={finishHave}
                  className="tr-btn-blue"
                >
                  That&apos;s everything
                </button>
              </div>
            </section>
          )}

          {activeStep === "person" && (
            <section aria-labelledby="q-heading">
              <h1
                id="q-heading"
                ref={headingRef}
                tabIndex={-1}
                className="tr-heading text-[40px] md:text-[56px] m-0"
              >
                Who&apos;s sending it?
              </h1>
              <p className="mt-3 mb-0 text-[15px] text-ink/80">
                These are sample people, so there&apos;s nothing to type.
              </p>

              {errorText && (
                <p role="alert" className="mt-5 mb-0 font-semibold text-ink">
                  {errorText}
                </p>
              )}

              <ul className="mt-6 border-t border-ink list-none m-0 p-0">
                {PEOPLE.map((p) => {
                  const active = person === p;
                  return (
                    <li key={p} className="border-b border-ink">
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => pickPerson(p)}
                        className={`w-full min-h-[56px] px-4 py-4 text-left border-0 cursor-pointer font-semibold text-[18px] transition-colors ${
                          active
                            ? "bg-blue text-white"
                            : "bg-white text-ink hover:bg-ink/[0.04]"
                        }`}
                      >
                        {p}
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-8">
                <button
                  type="button"
                  disabled={!person || submitting}
                  onClick={handleSend}
                  className="tr-btn-blue disabled:opacity-40 disabled:cursor-default"
                >
                  {submitting ? "Sending…" : "Send my list"}
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Right: Self-building checklist sheet */}
        <aside
          id="sheet"
          aria-label="Your list"
          className="lg:col-span-6 border border-ink p-6 md:p-8 bg-white overflow-hidden"
        >
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-ink">
            <h2 className="tr-heading text-[28px] md:text-[34px] m-0">
              Your list
            </h2>
            <span className="tr-tabular font-semibold text-[16px] text-ink">
              {activeDocs.length} of {DOCS.length}
            </span>
          </div>

          <ul className="list-none m-0 p-0">
            {DOCS.map((doc) => {
              const place = docIds.includes(doc.id)
                ? activeDocs.findIndex((d) => d.id === doc.id) + 1
                : 0;
              return (
                <li
                  key={doc.id}
                  className="tr-doc"
                  data-on={place > 0}
                  aria-hidden={place === 0}
                >
                  <div className="tr-doc-inner">
                    <div className="tr-doc-row">
                      <span className="tr-tabular text-[15px] font-semibold text-ink/70 w-5 shrink-0">
                        {place || ""}
                      </span>
                      <div className="flex-1">
                        <div className="font-extrabold text-[18px] text-ink">
                          {doc.name}
                        </div>
                        <p className="mt-1 mb-0 text-[15px] text-ink/80">
                          {doc.why}
                        </p>
                      </div>
                      <span aria-hidden="true" className="tr-doc-tab" />
                    </div>
                    <div className="tr-doc-rule" />
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>

      {/* Mobile bottom jump bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-ink tr-gutter py-2 flex items-center justify-between">
        <span className="tr-tabular font-semibold text-[15px]">
          Your list · {activeDocs.length} of {DOCS.length}
        </span>
        <a
          href="#sheet"
          className="min-h-[48px] px-4 inline-flex items-center font-semibold text-[15px] text-blue underline underline-offset-4"
        >
          View
        </a>
      </div>
    </div>
  );
}

export function ChecklistFlow() {
  return (
    <ReedConvex>
      <ChecklistInner />
    </ReedConvex>
  );
}
