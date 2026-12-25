import React from "react";

/**
 * Brand mark: "A" drawn as seven vertical hairline bars (1px and 2px widths)
 * on a 20x20 grid. Uses currentColor so it inverts automatically.
 */
export const BRAND_BARS = [
  { x: 0, y: 6, w: 2, h: 14 },
  { x: 3.5, y: 3, w: 1, h: 17 },
  { x: 6, y: 0, w: 2, h: 13 },
  { x: 9, y: 0, w: 2, h: 10 },
  { x: 12, y: 0, w: 2, h: 13 },
  { x: 15.5, y: 3, w: 1, h: 17 },
  { x: 18, y: 6, w: 2, h: 14 },
];

export function Mark({ size = 18 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      width={size}
      height={size}
      className="shrink-0"
      fill="currentColor"
    >
      {BRAND_BARS.map((b) => (
        <rect key={b.x} x={b.x} y={b.y} width={b.w} height={b.h} />
      ))}
    </svg>
  );
}

const STAGES = ["backlog", "unstarted", "started", "completed"] as const;

const STAGE_LABELS: Record<string, string> = {
  backlog: "Backlog",
  unstarted: "Planned",
  started: "In progress",
  completed: "Shipped",
  canceled: "Archived",
};

/** Five-cell fixed-scale status gauge (Section 9.10). */
export function StageGauge({
  type = "completed",
  label,
}: {
  type?: "backlog" | "unstarted" | "started" | "completed" | "canceled";
  label?: string;
}) {
  const index = STAGES.indexOf(type as (typeof STAGES)[number]);
  const filled = type === "completed" ? 5 : index + 1;
  const canceled = type === "canceled";
  const tint = `var(--state-${type})`;

  return (
    <span
      role="img"
      aria-label={label ?? STAGE_LABELS[type] ?? type}
      className="inline-flex shrink-0 gap-[2px]"
    >
      {[0, 1, 2, 3, 4].map((cell) => (
        <span
          key={cell}
          className="h-[7px] w-[9px]"
          style={{
            background:
              canceled && cell === 0
                ? `repeating-linear-gradient(135deg, ${tint} 0 1px, transparent 1px 3px)`
                : cell < filled
                  ? tint
                  : "color-mix(in srgb, currentColor 16%, transparent)",
            boxShadow:
              canceled && cell === 0 ? `inset 0 0 0 1px ${tint}` : undefined,
          }}
        />
      ))}
    </span>
  );
}

/** 24-tick hairline progress bar (Section 9.15). */
export function TickBar({
  percent,
  ticks = 24,
  label,
  className = "",
}: {
  percent: number;
  ticks?: number;
  label?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const filled = Math.round((clamped / 100) * ticks);

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`flex h-3 min-w-16 flex-1 items-stretch justify-between ${className}`}
    >
      {Array.from({ length: ticks }, (_, i) => (
        <span
          key={i}
          className={`w-px ${i < filled ? "bg-current" : "bg-rule"}`}
        />
      ))}
    </div>
  );
}

export interface SignalSeriesItem {
  label: string;
  primary: number;
  secondary?: number;
}

/**
 * 64px Signal Band between two `rule` hairlines (Section 9.17).
 * Draws hairline bars from real data series (never placeholder bars).
 */
export function SignalBand({
  items,
  ariaLabel,
  className = "",
}: {
  items: SignalSeriesItem[];
  ariaLabel: string;
  className?: string;
}) {
  const maxVal = Math.max(
    1,
    ...items.map((item) => Math.max(item.primary, item.secondary ?? 0)),
  );
  const slotWidth = 12;
  const totalSlots = Math.max(items.length * 4, 48);

  return (
    <figure aria-label={ariaLabel} className={className}>
      <div className="relative h-16 overflow-hidden border-y border-rule">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-40"
          style={{
            background:
              "repeating-linear-gradient(90deg, var(--border) 0 1px, transparent 1px 6px)",
          }}
        />
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${totalSlots * slotWidth} 100`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full text-foreground"
        >
          {items.map((item, idx) => {
            const xBase =
              items.length <= 1
                ? (totalSlots * slotWidth) / 2
                : (idx / (items.length - 1)) * (totalSlots * slotWidth - 18) + 4;
            const primaryHeight = Math.max(
              18,
              Math.round((item.primary / maxVal) * 100),
            );
            const secondaryHeight = item.secondary
              ? Math.max(14, Math.round((item.secondary / maxVal) * 75))
              : 0;

            return (
              <g key={`${item.label}-${idx}`}>
                {secondaryHeight > 0 && (
                  <rect
                    x={xBase}
                    y={100 - secondaryHeight}
                    width={4}
                    height={secondaryHeight}
                    fill="currentColor"
                    opacity={0.45}
                  />
                )}
                <rect
                  x={xBase + 6}
                  y={100 - primaryHeight}
                  width={Math.min(8, 2 + item.primary)}
                  height={primaryHeight}
                  fill="currentColor"
                />
              </g>
            );
          })}
        </svg>
      </div>
      {items.length > 0 && (
        <figcaption className="signal-label flex justify-between pt-2 text-[10px]">
          {items.map((item) => (
            <span key={item.label} className="truncate">
              {item.label}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
