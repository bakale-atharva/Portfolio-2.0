/// <reference types="react/canary" />
import { ViewTransition, type ReactNode } from "react";

// Next.js supplies `ViewTransition`; the React package that tests use does not.
const supported = !!ViewTransition;

/** Wipes one page away to show the next. Styled in `globals.css`. */
export function PageWipe({ children }: { children: ReactNode }) {
  if (!supported) return children;
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}

/** Carries a project's screenshot from its card to the top of its page. */
export function SharedShot({
  slug,
  children,
}: {
  slug: string;
  children: ReactNode;
}) {
  if (!supported) return children;
  return (
    <ViewTransition name={`shot-${slug}`} share="shot" default="none">
      {children}
    </ViewTransition>
  );
}
