import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

/**
 * Catches up with edits, and with days when the free search model was down.
 * Unchanged content is skipped, so most runs send nothing to the model.
 */
crons.interval(
  "refresh the Twin's search index",
  { hours: 24 },
  internal.twinSync.syncPortfolioToRag,
  {},
);

export default crons;
