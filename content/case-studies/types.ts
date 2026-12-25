import type { CaseStudy, CaseStudySource } from "../../convex/validators";

/**
 * A first version of a case study, written from the project's repository.
 * `sources` names the file behind each claim, for the owner's review; visitors
 * never see it. File paths are relative to that project's own repository.
 */
export type CaseStudyDraft = CaseStudy & {
  slug: string;
  sources: CaseStudySource[];
};
