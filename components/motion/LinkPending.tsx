"use client";

import { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";

/**
 * Goes inside a `Link`. Shows a bar at the top of the window while the next
 * page is on its way. A `loading.tsx` would do this too, but it makes missing
 * projects answer 200 instead of 404.
 */
export function LinkPending() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return createPortal(
    <div role="status" className="link-pending">
      <span className="sr-only">Loading page</span>
    </div>,
    document.body,
  );
}
