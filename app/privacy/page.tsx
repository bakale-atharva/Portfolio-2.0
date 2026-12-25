import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  ConsentBanner,
  PrivacyChoicesButton,
} from "@/components/portfolio/ConsentBanner";
import { PageWipe } from "@/components/motion/PageWipe";
import { Container } from "@/components/portfolio/Container";
import { BACK_LINK, PageHeader } from "@/components/portfolio/PageHeader";
import { getPortfolioContent } from "@/lib/portfolio";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What this site stores on your device, and what it does not.",
  alternates: { canonical: "/privacy" },
};

const STORED = [
  {
    key: "consent",
    purpose: "Remembers that you accepted.",
  },
  {
    key: "theme",
    purpose: "Remembers light or dark.",
  },
  {
    key: "twin_chat",
    purpose: "Reopens your AI Twin chat when you come back within the hour.",
  },
  {
    key: "twin_pass",
    purpose:
      "A random pass that keeps your AI Twin chat private to you. It is not linked to your name.",
  },
];

export default async function PrivacyPage() {
  const content = await getPortfolioContent();

  return (
    <PageWipe>
      <div className="min-h-screen bg-background text-foreground">
        <PageHeader
          back={
            <Link href="/" className={BACK_LINK}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to the portfolio
            </Link>
          }
        />

        <main className="py-12 sm:py-16">
          <Container>
            <div className="max-w-[65ch] space-y-10 text-[14.5px] leading-[1.7] text-muted-foreground">
              <div className="space-y-4">
                <h1 className="text-[44px] sm:text-[64px] leading-[0.95] font-semibold tracking-[-0.04em] text-foreground">
                  Privacy
                </h1>
                <p>
                  This site saves nothing on your device until you press Accept.
                  If you reject, everything still works, but your theme and AI
                  Twin chat reset when you reload. The site has no analytics and
                  no advertising.
                </p>
              </div>

              <section className="space-y-4">
                <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground">
                  Stored on your device after you accept
                </h2>
                <dl className="border-y border-rule divide-y divide-border">
                  {STORED.map((item) => (
                    <div key={item.key} className="py-3 space-y-1">
                      <dt className="data text-[12px] text-foreground break-all">
                        {item.key}
                      </dt>
                      <dd>{item.purpose}</dd>
                    </div>
                  ))}
                </dl>
                <p>
                  These stay in your browser&apos;s local storage until you reject
                  or clear your browser data. The public site sets no cookies.
                </p>
                <PrivacyChoicesButton />
                <p>
                  A rejection is not saved either, because saving it would mean
                  storing something. That is why the question returns on your next
                  visit.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground">
                  Contact form
                </h2>
                <p>
                  When you send a message, your name, email, message and the
                  service you chose are stored in this site&apos;s database so I can reply. Only the site owner
                  can read them, and they are kept until deleted. Your email is
                  also used to limit repeated sending. Ask by email and I will
                  delete your message.
                </p>
                <p>
                  So that I notice it soon, a new message can also alert me. An
                  email alert carries what you wrote, and passes through Resend, an
                  email delivery service, to reach my inbox. Alerts on Telegram and
                  Discord say only that a message arrived, with nothing about you.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground">
                  AI Twin messages
                </h2>
                <p>
                  When you send the AI Twin a message, Vercel, the service that
                  hosts this site, runs the chat and passes it to a free AI model
                  through NVIDIA or OpenRouter. They have their own rules for what
                  they keep, so please don&apos;t send anything sensitive.
                </p>
                <p>
                  A chat ends after an hour without messages, and its contents are
                  then deleted from Vercel. A record that a chat took place, with
                  its random ID, can stay longer.
                </p>
                <p>
                  To limit how much anyone can use it, the site&apos;s database
                  counts messages against your random ID and a code made from your
                  network address. The address can&apos;t be read back from the
                  code, and the code changes every day. What you write is not
                  saved there.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground">
                  Dashboard
                </h2>
                <p>
                  The owner&apos;s sign-in page at /dashboard uses cookies from
                  Clerk, the sign-in service. They are needed to sign in and are
                  never set by the public pages.
                </p>
              </section>

              {content && (
                <section className="space-y-4">
                  <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground">
                    Questions
                  </h2>
                  <p>
                    Email{" "}
                    <a
                      href={`mailto:${content.profile.email}`}
                      className="text-foreground underline break-all"
                    >
                      {content.profile.email}
                    </a>
                    .
                  </p>
                </section>
              )}
            </div>
          </Container>
        </main>
        <ConsentBanner />
      </div>
    </PageWipe>
  );
}
