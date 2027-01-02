"use client";

import { useEffect, useState } from "react";

const MINUTE_MS = 60_000;
const roundedNow = () => Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;

export function useClock(): number {
  const [now, setNow] = useState(roundedNow);

  useEffect(() => {
    const timer = setInterval(() => setNow(roundedNow()), MINUTE_MS / 4);
    return () => clearInterval(timer);
  }, []);

  return now;
}
