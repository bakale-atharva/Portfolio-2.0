import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ConsentBanner } from "@/components/portfolio/ConsentBanner";
import { Footer } from "@/components/portfolio/Footer";
import { BACK_LINK, PageHeader } from "@/components/portfolio/PageHeader";
import { PrintButton } from "@/components/portfolio/PrintButton";
import { Resume } from "@/components/portfolio/Resume";
import { getPortfolioContent } from "@/lib/portfolio";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getPortfolioContent();
  if (!content) return { title: "Résumé" };
  const { name, role } = content.profile;
  return {
    title: "Résumé",
    description: `The résumé of ${name}, ${role}: projects, skills and links.`,
    alternates: { canonical: "/resume" },
  };
}

export default async function ResumePage() {
  const content = await getPortfolioContent();
  if (!content) notFound();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="print:hidden">
        <PageHeader
          back={
            <Link href="/" className={BACK_LINK}>
              <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
              Portfolio
            </Link>
          }
        >
          <PrintButton />
        </PageHeader>
      </div>
      <main id="top">
        <Resume content={content} />
      </main>
      <div className="border-t border-rule print:hidden">
        <Footer profile={content.profile} />
        <ConsentBanner />
      </div>
    </div>
  );
}
