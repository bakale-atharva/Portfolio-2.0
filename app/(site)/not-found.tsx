import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ConsentBanner } from "@/components/portfolio/ConsentBanner";
import { Container } from "@/components/portfolio/Container";
import { BACK_LINK, PageHeader } from "@/components/portfolio/PageHeader";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This address doesn't lead anywhere.",
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <PageHeader
        back={
          <Link href="/" className={BACK_LINK}>
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            Back to the portfolio
          </Link>
        }
      />
      <main className="py-12 sm:py-16">
        <Container>
          <h1 className="text-[44px] sm:text-[64px] leading-[0.95] font-semibold tracking-[-0.04em]">
            Page not found
          </h1>
          <p className="mt-6 max-w-[60ch] text-[14.5px] leading-[1.7] text-muted-foreground">
            This address doesn&apos;t lead anywhere. The project may have been
            taken down, or the link may be mistyped.
          </p>
          <Link
            href="/#work"
            className="mt-8 inline-flex min-h-11 items-center bg-primary px-4 text-[14px] font-medium text-primary-foreground hover:bg-primary/85 transition-colors"
          >
            See all projects
          </Link>
        </Container>
      </main>
      <ConsentBanner />
    </div>
  );
}
