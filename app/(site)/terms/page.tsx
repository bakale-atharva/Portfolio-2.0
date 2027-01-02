import type { Metadata } from "next";
import Link from "next/link";
import {
  EmailLink,
  TextPage,
  TextSection,
} from "@/components/portfolio/TextPage";
import { getPortfolioContent } from "@/lib/portfolio";

export const metadata: Metadata = {
  title: "Terms",
  description:
    "The terms for using this site, its AI Twin and its contact form.",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  const content = await getPortfolioContent();

  return (
    <TextPage title="Terms" profile={content?.profile}>
      <p>
        These terms cover this website. By using it, you agree to them. Last
        updated 25 December 2026.
      </p>

      <TextSection title="Working together">
        <p>
          The services described here are an introduction, not a binding offer.
          Sending a message doesn&apos;t start a project or cost you anything.
          Price, scope, dates and who owns the work are agreed in writing before
          any work begins.
        </p>
      </TextSection>

      <TextSection title="What you can use">
        <p>
          The text, design and images on this site belong to{" "}
          {content?.profile.name ?? "the site owner"}, unless they belong to
          someone else, such as a product&apos;s name or logo. You&apos;re
          welcome to link to and quote the site. Please ask before copying more
          than that. Code on GitHub follows the licence in its own repository.
        </p>
      </TextSection>

      <TextSection title="AI Twin">
        <p>
          The AI Twin is a computer program, not a person. It can be wrong or
          out of date. Nothing it says is a quote, a promise or an agreement.
          Please check anything important with me first.
        </p>
      </TextSection>

      <TextSection title="Fair use">
        <p>
          Please don&apos;t try to break into the site, overload it, send spam
          through the contact form, or use the AI Twin for anything unlawful.
          Messages and chats have limits, and I may block misuse.
        </p>
      </TextSection>

      <TextSection title="Links and availability">
        <p>
          Project pages link to other sites, which have their own terms and
          which I may not control. This site is provided as it is. I try to keep
          it correct and online, but can&apos;t promise that it always will be.
        </p>
        <p>
          As far as the law allows, I&apos;m not responsible for losses that come
          from using this site. Nothing here limits rights that the law
          doesn&apos;t allow to be limited.
        </p>
      </TextSection>

      <TextSection title="Privacy and changes">
        <p>
          The{" "}
          <Link href="/privacy" className="text-foreground underline">
            privacy page
          </Link>{" "}
          explains what is stored. If these terms change, the date at the top
          changes too.
        </p>
      </TextSection>

      {content && (
        <TextSection title="Questions">
          <p>
            Email <EmailLink email={content.profile.email} />.
          </p>
        </TextSection>
      )}
    </TextPage>
  );
}
