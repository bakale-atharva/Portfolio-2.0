"use client";

import { Mark } from "@/components/datamatics/Marks";
import { enterWorld, useWorld } from "@/lib/world/store";

/**
 * `hero` is always drawn, so the headline never shifts. `compact` appears in
 * the header only on pages that have a world.
 */
export function EnterWorldButton({
  variant,
  onEnter,
}: {
  variant: "hero" | "compact";
  onEnter?: () => void;
}) {
  const support = useWorld((state) => state.support);
  const failed = useWorld((state) => state.failed);

  if (variant === "compact") {
    if (support !== "live" && support !== "still") return null;
    return (
      <button
        type="button"
        onClick={() => {
          onEnter?.();
          enterWorld();
        }}
        className="inline-flex h-8 items-center gap-1.5 border border-foreground px-2.5 text-[13px] text-foreground hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer max-md:h-11"
      >
        <Mark size={12} />
        <span>Enter</span>
      </button>
    );
  }

  if (support === "off") {
    return (
      <p role="status" className="text-[13px] leading-9 text-muted-foreground">
        {failed
          ? "The 3D city stopped working on this device. Everything else is below."
          : "This device can't show the 3D city. Everything else is below."}
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={enterWorld}
      className="inline-flex h-11 items-center gap-2.5 bg-primary px-5 text-[14px] font-medium text-primary-foreground hover:bg-primary/85 transition-colors cursor-pointer"
    >
      <Mark size={14} />
      <span>Enter the world</span>
    </button>
  );
}
