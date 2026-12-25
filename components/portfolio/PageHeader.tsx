import type { ReactNode } from "react";
import { Container } from "@/components/portfolio/Container";
import { ThemeToggle } from "@/components/portfolio/ThemeToggle";

/** The bar on every page that isn't the homepage: a way back, and the theme. */
export function PageHeader({
  back,
  children,
}: {
  back: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="border-b border-rule">
      <Container>
        <div className="flex h-12 items-center justify-between gap-3">
          {back}
          <div className="flex shrink-0 items-center gap-2">
            {children}
            <ThemeToggle />
          </div>
        </div>
      </Container>
    </header>
  );
}

export const BACK_LINK =
  "inline-flex h-11 min-w-0 items-center gap-2 text-[13.5px] text-muted-foreground hover:text-foreground transition-colors";
