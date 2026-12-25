import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackToProjects } from "@/components/portfolio/BackToProjects";
import { ConsentBanner } from "@/components/portfolio/ConsentBanner";
import { Footer } from "@/components/portfolio/Footer";
import { PageHeader } from "@/components/portfolio/PageHeader";
import { ProjectOverview, ProjectPager } from "@/components/portfolio/ProjectPage";
import { getPortfolioContent } from "@/lib/portfolio";
import { findProject, neighbours } from "@/lib/project";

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
  const { project } = await loadProject(params);
  return { title: project.title };
}

export default async function WorkPage({ params }: Props) {
  const { content, project } = await loadProject(params);

  return (
    <div
      id="top"
      className="flex min-h-screen flex-col bg-background text-foreground"
    >
      <PageHeader back={<BackToProjects />} />
      <main className="grow border-b border-rule">
        <ProjectOverview project={project} />
        <ProjectPager {...neighbours(content.projects, project.slug)} />
      </main>
      <Footer profile={content.profile} />
      <ConsentBanner />
    </div>
  );
}
