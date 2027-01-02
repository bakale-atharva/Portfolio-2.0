import type { Metadata } from "next";
import { PrivacyChoicesButton } from "@/components/portfolio/ConsentBanner";
import {
  EmailLink,
  TextPage,
  TextSection,
} from "@/components/portfolio/TextPage";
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
    <TextPage title="Privacy" profile={content?.profile}>
      <p>
        This site saves nothing on your device until you press Accept. If you
        reject, everything still works, but your theme and AI Twin chat reset
        when you reload, and your visit isn&apos;t counted. The site has no
        advertising.
      </p>

      <TextSection title="Stored on your device after you accept">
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
      </TextSection>

      <TextSection title="Visit counts">
        <p>
          If you accept, Vercel Web Analytics counts the pages you open. It
          records the page and time, the site that sent you here, your rough
          location (country, region and city), and your type of device, system
          and browser. It uses no cookies. It tells visits apart with a code made
          from your request, which Vercel discards after 24 hours. If you reject,
          nothing is counted.
        </p>
      </TextSection>

      <TextSection title="Contact form">
        <p>
          When you send a message, your name, email, message and the
          service you chose are stored in this site&apos;s database so I can
          reply. Only the site owner can read them, and they are kept until deleted. Your email is
          also used to limit repeated sending. Ask by email and I will
          delete your message.
        </p>
        <p>
          So that I notice it soon, a new message can also alert me. An
          email alert carries what you wrote, and passes through Resend, an
          email delivery service, to reach my inbox. Alerts on Telegram and
          Discord say only that a message arrived, with nothing about you.
        </p>
      </TextSection>

      <TextSection title="AI Twin messages">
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
      </TextSection>

      <TextSection title="Dashboard">
        <p>
          The owner&apos;s sign-in page at /dashboard uses cookies from
          Clerk, the sign-in service. They are needed to sign in and are
          never set by the public pages.
        </p>
      </TextSection>

      <TextSection title="Sample videos">
        <p>
          Sample videos open on YouTube, which has its own privacy policy. The
          sample sites use made-up people, so there&apos;s nothing to type.
          Please don&apos;t enter real details.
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
