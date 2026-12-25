import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LinkPending } from "@/components/motion/LinkPending";
import { EmailLink, TextPage } from "@/components/portfolio/TextPage";
import { getPortfolioContent } from "@/lib/portfolio";

export const metadata: Metadata = {
  title: "Thank you",
  description: "Your message was sent.",
  alternates: { canonical: "/thank-you" },
  // Only makes sense after sending a message.
  robots: { index: false },
};

export default async function ThankYouPage() {
  const content = await getPortfolioContent();

  return (
    <TextPage title="Thank you" profile={content?.profile}>
      <div className="space-y-4">
        <p className="text-[17px] text-foreground">
          Your message was sent. I&apos;ll reply to the email address you gave.
        </p>
        {content && (
          <p>
            Forgot something? Write to{" "}
            <EmailLink email={content.profile.email} />.
          </p>
        )}
      </div>
      <Link
        href="/#work"
        className="inline-flex min-h-11 items-center gap-2 bg-primary px-4 text-[14px] font-medium text-primary-foreground hover:bg-primary/85 transition-colors"
      >
        See my projects
        <ArrowRight className="size-3.5" aria-hidden="true" />
        <LinkPending />
      </Link>
    </TextPage>
  );
}
