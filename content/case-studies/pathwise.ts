import type { CaseStudyDraft } from "./types";

export const pathwise: CaseStudyDraft = {
  slug: "pathwise",
  problem:
    "Job boards match on keywords. A search for \"frontend\" misses a good role with a different title, and shows plenty you'd never get. Then every application needs its own version of your résumé, which takes long enough that most people send the same one everywhere.\n\nPathwise ranks open jobs by how well they fit you and says why. Its assistant then suggests résumé changes for one specific role, using only the experience you really have.",
  audience:
    "People looking for work. Employers also get a team space to post their own listings.",
  role: "Design, frontend, backend and the AI agent. I built the ranking, the résumé workflow and the employer side.",
  constraints: [
    "It had to run on free AI models only, and refuse any request that could cost money.",
    "A score nobody can explain isn't useful, so every ranking has to show its reasons.",
    "A résumé is personal. The assistant may suggest changes, but never make them alone.",
    "The assistant must act only for the signed-in person, whatever the model says.",
  ],
  diagram: {
    caption: "How a profile becomes ranked jobs and a tailored résumé.",
    nodes: [
      {
        id: "profile",
        label: "Profile and résumé",
        detail: "Skills, experience and target roles",
      },
      {
        id: "meaning",
        label: "Meaning score",
        detail: "Compares embeddings of the profile and the job",
      },
      {
        id: "rules",
        label: "Skill score",
        detail: "Skills, experience, location and job title",
      },
      {
        id: "ranking",
        label: "Ranked jobs",
        detail: "60% meaning, 40% skills, with reasons",
      },
      {
        id: "agent",
        label: "AI agent",
        detail: "Reads the job and résumé, then suggests edits",
      },
      {
        id: "review",
        label: "Your review",
        detail: "Accept or reject each change",
      },
    ],
    links: [
      { from: "profile", to: "meaning", label: "Text to compare" },
      { from: "profile", to: "rules", label: "Facts to check" },
      { from: "meaning", to: "ranking", label: "60%" },
      { from: "rules", to: "ranking", label: "40%" },
      { from: "ranking", to: "agent", label: "The role you picked" },
      { from: "agent", to: "review", label: "Pending suggestions" },
    ],
  },
  decisions: [
    {
      title: "Blend meaning with plain rules",
      choice:
        "Each job gets two scores. One compares the meaning of your profile and the posting. The other is plain arithmetic on skills, years of experience, location and title. The result is 60% the first and 40% the second, shown with the skills you match and the ones you're missing.",
      tradeoff:
        "The weights are my judgement. They haven't been tuned on real hiring results.",
    },
    {
      title: "Suggestions, never silent edits",
      choice:
        "The agent saves each résumé change as a pending suggestion that quotes the exact text it would replace. Accepting one for a specific job changes a copy made for that job, so your main résumé stays as you wrote it.",
      tradeoff:
        "It's slower than rewriting the whole page at once. If you edit the quoted text first, the suggestion no longer fits and you have to ask again.",
    },
    {
      title: "Two locks against paid AI",
      choice:
        "OpenRouter model names must end in \":free\" or the code stops. Every request there also sets a maximum price of zero, so the provider refuses it instead of charging. Groq is used on its free plan, with no payment method on the account.",
      tradeoff:
        "Free models have daily limits and are sometimes busy, so the app tries several in turn and can still run out.",
    },
  ],
  outcome:
    "A working product with a live demo: ranked jobs with a score breakdown, skill gaps, résumé versions, cover letters, application tracking and an employer workspace. The demo runs on made-up companies and jobs.",
  nextSteps:
    "I would add automated tests for the scoring, which has none today, and check the 60/40 split against real choices people make. The meaning search returns at most 256 jobs, so a large job board would need another approach.",
  screenshots: [],
  sources: [
    {
      claim: "Built by one person (git history)",
      file: "git shortlog -sn",
    },
    {
      claim: "The final score is 60% meaning and 40% skills",
      file: "convex/lib/matching.ts (blendScore)",
    },
    {
      claim: "The skill score covers skills, experience, location and title, with reasons",
      file: "convex/lib/matching.ts (scoreMatch)",
    },
    {
      claim: "Profiles and jobs are compared with embeddings",
      file: "convex/embeddings.ts (computeMatches)",
    },
    {
      claim: "Suggestions stay pending until the person accepts them",
      file: "agent/tools/suggest_resume_change.ts, convex/resumeSuggestions.ts",
    },
    {
      claim: "Accepting one for a job changes a copy, and stale quotes are refused",
      file: "convex/lib/resumes.ts (getOrCreateVersion), convex/lib/resumeEdits.ts",
    },
    {
      claim: "Only free models, with a maximum price of zero on OpenRouter",
      file: "agent/lib/openrouter.ts, convex/embeddings.ts",
    },
    {
      claim: "Please confirm: the Groq account has no payment method",
      file: "agent/lib/groq.ts says so in a comment; the code can't check it",
    },
    {
      claim: "The agent acts only for the signed-in person",
      file: "agent/lib/pathwise.ts, convex/agentApi.ts",
    },
    {
      claim: "The demo data is fictional",
      file: "README.md (Seed demo data), convex/seedData.ts",
    },
    {
      claim: "There are no automated tests",
      file: "package.json has no test script",
    },
    {
      claim: "The meaning search returns at most 256 jobs",
      file: "convex/embeddings.ts (computeMatches, limit: 256)",
    },
    {
      claim: "Please confirm: the problem as you see it, and what you'd change",
      file: "Your view, not in the code",
    },
  ],
};
