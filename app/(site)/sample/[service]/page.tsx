import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { LinkPending } from "@/components/motion/LinkPending";
import { PageWipe } from "@/components/motion/PageWipe";
import { ConsentBanner } from "@/components/portfolio/ConsentBanner";
import { ConceptSites } from "@/components/portfolio/ConceptSites";
import { Container } from "@/components/portfolio/Container";
import { Footer } from "@/components/portfolio/Footer";
import { BACK_LINK, PageHeader } from "@/components/portfolio/PageHeader";
import { SampleCard } from "@/components/portfolio/SampleCard";
import { getPortfolioContent } from "@/lib/portfolio";
import {
  hasSample,
  samplePath,
  sampleSites,
  serviceSlug,
  youtubeId,
} from "@/lib/sample";

interface SamplePageProps {
  params: Promise<{ service: string }>;
}

async function resolveSample(slug: string) {
  const content = await getPortfolioContent();
  if (!content) return null;

  const service = content.services.find((s) => serviceSlug(s.title) === slug);
  if (!service || !hasSample(service)) return null;

  return {
    content,
    service,
    videoId: youtubeId(service.videoUrl),
    sites: sampleSites(service.title),
  };
}

export async function generateMetadata({
  params,
}: SamplePageProps): Promise<Metadata> {
  const { service: slug } = await params;
  const resolved = await resolveSample(slug);
  if (!resolved) return { title: "Sample" };

  const { service } = resolved;
  return {
    title: service.title,
    description: service.problem || service.description,
    alternates: { canonical: samplePath(service.title) },
  };
}

export default async function ServiceSamplePage({ params }: SamplePageProps) {
  const { service: slug } = await params;
  const resolved = await resolveSample(slug);
  if (!resolved) notFound();

  const { content, service, videoId, sites } = resolved;

  return (
    <PageWipe>
      <div className="min-h-screen bg-background text-foreground">
        <PageHeader
          back={
            <Link href="/#services" className={BACK_LINK}>
              <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
              Services
              <LinkPending />
            </Link>
          }
        />

        <main id="top" className="py-12 sm:py-16">
          <Container>
            <header className="border-b border-rule pb-8 sm:pb-10">
              <p className="signal-label">SERVICE SAMPLE</p>
              <h1 className="mt-4 text-[36px] leading-[0.95] font-semibold tracking-[-0.04em] sm:text-[44px] lg:text-[64px]">
                {service.title}
              </h1>
            </header>

            <div className="py-10 sm:py-12">
              <SampleCard service={service} videoId={videoId} />
            </div>

            {sites.length > 0 && (
              <div className="border-t border-rule py-10 sm:py-12">
                <ConceptSites sites={sites} heading="h2" />
              </div>
            )}

            <div className="border-t border-rule pt-8">
              <Link
                href="/sample"
                className="inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <span>All samples</span>
                <LinkPending />
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </Link>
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
