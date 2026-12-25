import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LinkPending } from "@/components/motion/LinkPending";
import { PageWipe } from "@/components/motion/PageWipe";
import { ConsentBanner } from "@/components/portfolio/ConsentBanner";
import { Container } from "@/components/portfolio/Container";
import { Footer } from "@/components/portfolio/Footer";
import { BACK_LINK, PageHeader } from "@/components/portfolio/PageHeader";
import type { Profile } from "@/lib/content";

/** A plain page of text: privacy, terms and thank you. */
export function TextPage({
  title,
  profile,
  children,
}: {
  title: string;
  /** Missing when the content can't be read. The text still shows. */
  profile?: Profile;
  children: ReactNode;
}) {
  return (
    <PageWipe>
      <div
        id="top"
        className="flex min-h-screen flex-col bg-background text-foreground"
      >
        <PageHeader
          back={
            <Link href="/" className={BACK_LINK}>
              <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
              Back to the portfolio
              <LinkPending />
            </Link>
          }
        />
        <main className="grow py-12 sm:py-16">
          <Container>
            <div className="max-w-[65ch] space-y-10 text-[14.5px] leading-[1.7] text-muted-foreground">
              <h1 className="mb-4 text-[44px] sm:text-[64px] leading-[0.95] font-semibold tracking-[-0.04em] text-foreground">
                {title}
              </h1>
              {children}
            </div>
          </Container>
        </main>
        {profile && (
          <div className="border-t border-rule">
            <Footer profile={profile} />
          </div>
        )}
        <ConsentBanner />
      </div>
    </PageWipe>
  );
}

export function TextSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function EmailLink({ email }: { email: string }) {
  return (
    <a
      href={`mailto:${email}`}
      className="text-foreground underline wrap-anywhere"
    >
      {email}
    </a>
  );
}
