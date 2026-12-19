import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";

export function EasterEgg() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-6">
      <div className="max-w-xl w-full border border-destructive">
        <div
          aria-hidden="true"
          className="h-8 border-b border-destructive/40 opacity-60"
          style={{
            background:
              "repeating-linear-gradient(90deg, var(--border) 0 1px, transparent 1px 6px)",
          }}
        />
        <div className="p-6 space-y-4">
          <span className="data text-[11px] uppercase tracking-[0.14em] text-destructive">
            ACCESS DENIED / 403
          </span>
          <h1 className="text-[20px] leading-7 font-semibold tracking-[-0.02em] text-foreground">
            This account does not have editor access.
          </h1>
          <p className="max-w-[60ch] text-[14px] leading-6 text-muted-foreground">
            Return to the public portfolio or sign out to switch accounts.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/"
              className="inline-flex items-center justify-center h-9 px-3.5 bg-primary text-primary-foreground hover:bg-primary/85 text-[13px] font-medium transition-colors"
            >
              Back to portfolio
            </Link>
            <SignOutButton>
              <button
                type="button"
                className="inline-flex items-center justify-center h-9 px-3.5 border border-rule text-foreground hover:border-foreground text-[13px] font-medium transition-colors cursor-pointer"
              >
                Sign out
              </button>
            </SignOutButton>
          </div>
        </div>
      </div>
    </div>
  );
}
