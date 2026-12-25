"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { CaseStudy } from "@/components/portfolio/CaseStudy";
import { Container } from "@/components/portfolio/Container";
import { PageHeader } from "@/components/portfolio/PageHeader";
import { ProjectOverview } from "@/components/portfolio/ProjectPage";
import { api } from "@/convex/_generated/api";

/** The project's real page, drafts included. Follows saves as they happen. */
export function CaseStudyPreview({ slug }: { slug: string }) {
  const { isAuthenticated } = useConvexAuth();
  const preview = useQuery(
    api.caseStudies.getPreview,
    isAuthenticated ? { slug } : "skip",
  );

  return (
    <>
      <PageHeader
        back={
          <p className="min-w-0 truncate text-[13.5px]">
            Private preview
            <span className="text-muted-foreground max-sm:hidden">
              , only you can see this
            </span>
          </p>
        }
      />
      <main>
        {preview ? (
          <>
            <ProjectOverview project={preview.project} />
            {preview.study && <CaseStudy study={preview.study} />}
          </>
        ) : (
          <Container className="py-12 text-[14px] text-muted-foreground">
            {preview === null ? "There is no project at this address." : "Loading…"}
          </Container>
        )}
      </main>
    </>
  );
}
