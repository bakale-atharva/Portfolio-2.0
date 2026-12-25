import { RAG } from "@convex-dev/rag";
import { components } from "./_generated/api";
import {
  EMBEDDING_DIMENSIONS,
  getTwinEmbeddingModel,
} from "./lib/aiProviders";

export const TWIN_NAMESPACE = "atharva_twin";
export const RESUME_KEY = "portfolio:resume";

export type RagSourceType =
  | "profile"
  | "about"
  | "project"
  | "caseStudy"
  | "history"
  | "service"
  | "skill"
  | "metric"
  | "resume"
  | "note";

export type RagFilterSchemas = {
  sourceType: RagSourceType;
  sourceId: string;
};

export type RagEntryMetadata = {
  sourceType: RagSourceType;
  sourceId: string;
  title: string;
};

export const rag = new RAG<RagFilterSchemas, RagEntryMetadata>(
  components.rag,
  {
    textEmbeddingModel: getTwinEmbeddingModel(),
    embeddingDimension: EMBEDDING_DIMENSIONS,
    filterNames: ["sourceType", "sourceId"],
  },
);
