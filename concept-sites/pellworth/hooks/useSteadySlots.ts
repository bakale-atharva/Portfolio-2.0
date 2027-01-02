"use client";

import { useState } from "react";
import type { SlotDay } from "@/concept-sites/pellworth/lib/frontdesk";

/**
 * The clock in the query changes every minute, which makes it load again.
 * Keep showing the last times for the same choice until the new ones arrive.
 */
export function useSteadySlots(
  key: string,
  days: SlotDay[] | undefined
): SlotDay[] | undefined {
  const [last, setLast] = useState<{ key: string; days: SlotDay[] } | null>(
    null
  );
  if (days !== undefined && (last?.days !== days || last.key !== key)) {
    setLast({ key, days });
  }
  return days ?? (last?.key === key ? last.days : undefined);
}
