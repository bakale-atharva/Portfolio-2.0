import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ConsentBanner } from "@/components/portfolio/ConsentBanner";
import { Footer } from "@/components/portfolio/Footer";
import { BACK_LINK, PageHeader } from "@/components/portfolio/PageHeader";
import { ProjectOverview } from "@/components/portfolio/ProjectPage";
import { getPortfolioContent } from "@/lib/portfolio";
import { findProject } from "@/lib/project";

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
      <PageHeader
        back={
          <Link href="/#work" className={BACK_LINK}>
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            All projects
          </Link>
        }
      />
      <main className="grow border-b border-rule">
        <ProjectOverview project={project} />
      </main>
      <Footer profile={content.profile} />
      <ConsentBanner />
    </div>
  );
}
