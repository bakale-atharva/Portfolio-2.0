import { StructuredData } from "@/components/portfolio/StructuredData";
import { projectData } from "@/lib/structuredData";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackToProjects } from "@/components/portfolio/BackToProjects";
import { CaseStudy } from "@/components/portfolio/CaseStudy";
import { PageWipe } from "@/components/motion/PageWipe";
import { ConsentBanner } from "@/components/portfolio/ConsentBanner";
import { Footer } from "@/components/portfolio/Footer";
import { PageHeader } from "@/components/portfolio/PageHeader";
import {
  ProjectEnquiry,
  ProjectOverview,
  ProjectPager,
} from "@/components/portfolio/ProjectPage";
import { StickyCta } from "@/components/portfolio/StickyCta";
import { getCaseStudy, getPortfolioContent } from "@/lib/portfolio";
import { findProject, neighbours, projectPath, shorten } from "@/lib/project";

interface Props {
  params: Promise<{ slug: string }>;
}

/** Published projects only: the content query never returns the others. */
async function loadProject(params: Props["params"]) {
  const { slug } = await params;
  const content = await getPortfolioContent();
  // An outage is not a missing page, so search engines must not see a 404.
  if (!content) throw new Error("Project content is unavailable.");
  const project = findProject(content.projects, slug);
  if (!project) notFound();
  return { content, project };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { content, project } = await loadProject(params);
  const { profile, seo } = content;
  const path = projectPath(project.slug);
  const title = `${project.title} | ${profile.name}`;
  const description = shorten(project.summary, 160) || seo.description;

  return {
    title: project.title,
    description,
    alternates: { canonical: path },
    // The picture comes from opengraph-image.tsx beside this file.
    openGraph: {
      title,
      description,
      url: path,
      siteName: `${profile.name} — Portfolio`,
      locale: "en_US",
      type: "article",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function WorkPage({ params }: Props) {
  const { content, project } = await loadProject(params);
  const study = await getCaseStudy(project.slug);

  return (
    <PageWipe>
      <div
        id="top"
        className="flex min-h-screen flex-col bg-background text-foreground"
      >
        <StructuredData data={projectData(content, project)} />
        <PageHeader back={<BackToProjects />} />
        <main className="grow border-b border-rule">
          <ProjectOverview project={project} />
          {study && <CaseStudy study={study} />}
          <ProjectEnquiry project={project.title} />
          <ProjectPager {...neighbours(content.projects, project.slug)} />
        </main>
        <Footer profile={content.profile} />
        <StickyCta href="/#contact" enquiry={{ project: project.title }} />
        <ConsentBanner />
      </div>
    </PageWipe>
  );
}
