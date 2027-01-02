"use client";

import { addDays, dateInNewYork, formatClock, formatDate } from "@/concept-sites/pellworth/lib/dates";
import type { SlotDay } from "@/concept-sites/pellworth/lib/frontdesk";

const SLOT_DAYS = 7;

export function WeekPicker({
  days,
  from,
  date,
  now,
  maxAdvanceDays,
  selected,
  onWeek,
  onDate,
  onSelect,
}: {
  days: SlotDay[] | undefined;
  from: string;
  date: string | null;
  now: number;
  maxAdvanceDays: number;
  selected: number | null;
  onWeek: (from: string) => void;
  onDate: (date: string) => void;
  onSelect: (startsAt: number) => void;
}) {
  const today = dateInNewYork(now);
  const last = addDays(today, maxAdvanceDays);
  const next = addDays(from, SLOT_DAYS);
  const previous = addDays(from, -SLOT_DAYS);

  const dates = Array.from({ length: SLOT_DAYS }, (_, i) => addDays(from, i));
  const chosen =
    date ?? days?.find((entry) => entry.slots.length > 0)?.date ?? null;
  const slots = days?.find((entry) => entry.date === chosen)?.slots ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="m-0 font-medium text-ink">
          {formatDate(from, { month: "long", year: "numeric" })}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={from <= today}
            onClick={() => onWeek(previous < today ? today : previous)}
            className="min-h-[48px] px-5 border border-ink bg-ground text-ink text-[15px] font-medium cursor-pointer hover:border-action hover:text-action disabled:opacity-35 disabled:cursor-default disabled:hover:border-ink disabled:hover:text-ink transition-colors"
          >
            Earlier
          </button>
          <button
            type="button"
            disabled={next > last}
            onClick={() => onWeek(next)}
            className="min-h-[48px] px-5 border border-ink bg-ground text-ink text-[15px] font-medium cursor-pointer hover:border-action hover:text-action disabled:opacity-35 disabled:cursor-default disabled:hover:border-ink disabled:hover:text-ink transition-colors"
          >
            Later
          </button>
        </div>
      </div>

      <div
        role="group"
        aria-label="Day"
        className="grid grid-cols-7 gap-1 sm:gap-2"
      >
        {dates.map((day) => {
          const count = days?.find((entry) => entry.date === day)?.slots.length;
          const isChosen = day === chosen;
          const disabled = !count;
          const fullLabel = `${formatDate(day, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}${count === 0 ? ", no free times" : ""}`;

          return (
            <button
              key={day}
              type="button"
              aria-pressed={isChosen}
              aria-label={fullLabel}
              disabled={disabled}
              onClick={() => onDate(day)}
              className={`min-h-[64px] flex flex-col items-center justify-center gap-0.5 border text-center transition-colors ${
                isChosen
                  ? "bg-action text-ground border-action cursor-pointer"
                  : disabled
                  ? "bg-ground text-ink/35 border-[var(--hairline)] cursor-default"
                  : "bg-ground text-ink border-[var(--hairline)] hover:border-ink cursor-pointer"
              }`}
            >
              <span className="text-[12px]">
                {formatDate(day, { weekday: "short" })}
              </span>
              <span className="text-[17px] font-medium pw-tabular">
                {formatDate(day, { day: "numeric" })}
              </span>
            </button>
          );
        })}
      </div>

      <div className="min-h-[368px] lg:min-h-[250px]">
        {days === undefined ? (
          <div
            aria-busy="true"
            aria-label="Loading times"
            className="grid grid-cols-3 lg:grid-cols-5 gap-2"
          >
            {Array.from({ length: 15 }, (_, i) => (
              <div
                key={i}
                className="min-h-[48px] border border-[var(--hairline)] bg-ink/[0.03]"
              />
            ))}
          </div>
        ) : slots.length === 0 ? (
          <div className="border-t border-[var(--hairline)] pt-6 flex flex-col items-start gap-4">
            <p className="m-0 text-ink">
              Nothing left this week. Try the next one.
            </p>
            {next <= last && (
              <button
                type="button"
                onClick={() => onWeek(next)}
                className="min-h-[48px] px-5 border border-ink bg-ground text-ink text-[15px] font-medium cursor-pointer hover:border-action hover:text-action transition-colors"
              >
                Later
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div
              role="group"
              aria-label="Start time"
              className="grid grid-cols-3 lg:grid-cols-5 gap-2"
            >
              {slots.map(({ startsAt }) => {
                const label = formatClock(startsAt);
                const isSelected = startsAt === selected;
                return (
                  <button
                    key={startsAt}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelect(startsAt)}
                    className={`min-h-[48px] px-2 border text-[15px] font-medium pw-tabular cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-action text-ground border-action"
                        : "bg-ground text-ink border-[var(--hairline)] hover:border-ink"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="m-0 text-[14px] text-ink/75">
              Times are in New York.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
