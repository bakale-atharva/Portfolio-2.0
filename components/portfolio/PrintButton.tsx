"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-11 sm:h-8 items-center gap-2 border border-rule px-3 text-[13px] font-medium hover:border-foreground transition-colors cursor-pointer"
    >
      <Printer className="size-3.5" aria-hidden="true" />
      Print
    </button>
  );
}
