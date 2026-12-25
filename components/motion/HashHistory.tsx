"use client";

import { useEffect } from "react";

const ROUTER_KEYS = ["__NA", "__PRIVATE_NEXTJS_INTERNALS_TREE"];

/**
 * A plain `#section` link makes a history entry the Next.js router doesn't
 * recognise. Going Back to it from another page then changes the address and
 * leaves the old page on screen. This gives such entries the router's note.
 *
 * Renders nothing.
 */
export function HashHistory() {
  useEffect(() => {
    let note: Record<string, unknown> | null = null;

    const beforeJump = () => {
      const { state } = window.history;
      if (!state?.__NA) return;
      note = Object.fromEntries(ROUTER_KEYS.map((key) => [key, state[key]]));
    };
    const afterJump = () => {
      if (!window.history.state && note) {
        window.history.replaceState(note, "", window.location.href);
      }
    };

    document.addEventListener("click", beforeJump, true);
    window.addEventListener("hashchange", afterJump);
    return () => {
      document.removeEventListener("click", beforeJump, true);
      window.removeEventListener("hashchange", afterJump);
    };
  }, []);

  return null;
}
