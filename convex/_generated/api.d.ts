/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as alerts from "../alerts.js";
import type * as approvedText from "../approvedText.js";
import type * as caseStudies from "../caseStudies.js";
import type * as caseStudyDrafts from "../caseStudyDrafts.js";
import type * as crons from "../crons.js";
import type * as files from "../files.js";
import type * as history from "../history.js";
import type * as howIWork from "../howIWork.js";
import type * as http from "../http.js";
import type * as lib_aiProviders from "../lib/aiProviders.js";
import type * as lib_alertChannels from "../lib/alertChannels.js";
import type * as lib_contact from "../lib/contact.js";
import type * as lib_freeModels from "../lib/freeModels.js";
import type * as lib_owner from "../lib/owner.js";
import type * as lib_projects from "../lib/projects.js";
import type * as lib_published from "../lib/published.js";
import type * as lib_rateLimits from "../lib/rateLimits.js";
import type * as lib_twinDocs from "../lib/twinDocs.js";
import type * as messages from "../messages.js";
import type * as portfolio from "../portfolio.js";
import type * as rag from "../rag.js";
import type * as seed from "../seed.js";
import type * as twin from "../twin.js";
import type * as twinAgent from "../twinAgent.js";
import type * as twinLimits from "../twinLimits.js";
import type * as twinSearch from "../twinSearch.js";
import type * as twinSync from "../twinSync.js";
import type * as twinSyncNode from "../twinSyncNode.js";
import type * as validators from "../validators.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  alerts: typeof alerts;
  approvedText: typeof approvedText;
  caseStudies: typeof caseStudies;
  caseStudyDrafts: typeof caseStudyDrafts;
  crons: typeof crons;
  files: typeof files;
  history: typeof history;
  howIWork: typeof howIWork;
  http: typeof http;
  "lib/aiProviders": typeof lib_aiProviders;
  "lib/alertChannels": typeof lib_alertChannels;
  "lib/contact": typeof lib_contact;
  "lib/freeModels": typeof lib_freeModels;
  "lib/owner": typeof lib_owner;
  "lib/projects": typeof lib_projects;
  "lib/published": typeof lib_published;
  "lib/rateLimits": typeof lib_rateLimits;
  "lib/twinDocs": typeof lib_twinDocs;
  messages: typeof messages;
  portfolio: typeof portfolio;
  rag: typeof rag;
  seed: typeof seed;
  twin: typeof twin;
  twinAgent: typeof twinAgent;
  twinLimits: typeof twinLimits;
  twinSearch: typeof twinSearch;
  twinSync: typeof twinSync;
  twinSyncNode: typeof twinSyncNode;
  validators: typeof validators;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rag: import("@convex-dev/rag/_generated/component.js").ComponentApi<"rag">;
  agent: import("@convex-dev/agent/_generated/component.js").ComponentApi<"agent">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
