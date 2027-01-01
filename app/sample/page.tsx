import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LinkPending } from "@/components/motion/LinkPending";
import { PageWipe } from "@/components/motion/PageWipe";
import { ConsentBanner } from "@/components/portfolio/ConsentBanner";
import { Container } from "@/components/portfolio/Container";
import { Footer } from "@/components/portfolio/Footer";
import { BACK_LINK, PageHeader } from "@/components/portfolio/PageHeader";
import { SampleCard } from "@/components/portfolio/SampleCard";
import { getPortfolioContent } from "@/lib/portfolio";
import { youtubeId } from "@/lib/sample";

export const metadata: Metadata = {
  title: "Samples",
  description:
    "Short demos of each service. The businesses are made up. The software is real.",
  alternates: { canonical: "/sample" },
};

export default async function SampleDirectoryPage() {
  const content = await getPortfolioContent();
  if (!content) notFound();

  const samples = content.services.flatMap((service) => {
    const videoId = youtubeId(service.videoUrl);
    return videoId ? [{ service, videoId }] : [];
  });

  if (samples.length === 0) notFound();

  return (
    <PageWipe>
      <div className="min-h-screen bg-background text-foreground">
        <PageHeader
          back={
            <Link href="/" className={BACK_LINK}>
              <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
              Portfolio
              <LinkPending />
            </Link>
          }
        />

        <main id="top" className="py-12 sm:py-16">
          <Container>
            <header className="border-b border-rule pb-8 sm:pb-10">
              <p className="signal-label">
                SAMPLES / {String(samples.length).padStart(2, "0")}
              </p>
              <h1 className="mt-4 text-[36px] leading-[0.95] font-semibold tracking-[-0.04em] sm:text-[44px] lg:text-[64px]">
                See it working.
              </h1>
              <p className="mt-4 max-w-[60ch] text-[14.5px] leading-6 text-muted-foreground">
                Short demos of each service. The businesses are made up. The
                software is real.
              </p>
            </header>

            <div className="divide-y divide-rule">
              {samples.map(({ service, videoId }) => (
                <div key={service.id} className="py-10 sm:py-12">
                  <SampleCard service={service} videoId={videoId} linkTitle />
                </div>
              ))}
            </div>
          </Container>
        </main>

        <div className="border-t border-rule">
          <Footer profile={content.profile} />
          <ConsentBanner />
        </div>
      </div>
    </PageWipe>
  );
}
