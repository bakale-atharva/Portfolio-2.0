import type { CaseStudyDraft } from "./types";

export const resolvd: CaseStudyDraft = {
  slug: "resolvd",
  problem:
    "Support teams answer the same questions again and again, while the answers already sit in their help articles, PDFs and website. A chatbot that guesses makes things worse: customers get confident, wrong replies and nobody on the team notices.\n\nResolvd puts one chat widget on a company's site. An AI agent answers from that company's own content and shows where each answer came from. When it can't help, a person takes over the same conversation.",
  audience:
    "Software companies with a small support team, each with its own private workspace.",
  role: "Design, frontend and backend. I built the dashboard, the chat widget, the knowledge base and the billing limits.",
  constraints: [
    "Many companies share one system, so one company must never see another's data.",
    "The widget runs on websites I don't control, so it can't depend on their code or break it.",
    "The crawler fetches addresses typed in by users, which could be aimed at private networks.",
    "Only free AI models may be called, so a wrong setting can't create a bill.",
  ],
  diagram: {
    caption:
      "A visitor's question, from the widget to a cited answer or a teammate.",
    nodes: [
      {
        id: "site",
        label: "Customer's website",
        detail: "One script tag loads the widget",
      },
      {
        id: "widget",
        label: "Chat widget",
        detail: "Runs in its own iframe, apart from the page",
      },
      {
        id: "backend",
        label: "Convex backend",
        detail: "Checks the workspace, limits and plan",
      },
      {
        id: "knowledge",
        label: "Knowledge base",
        detail: "Articles, PDFs and crawled pages, kept per company",
      },
      {
        id: "agent",
        label: "AI agent",
        detail: "Answers from the matches and cites them",
      },
      {
        id: "inbox",
        label: "Team inbox",
        detail: "A teammate can take over at any point",
      },
    ],
    links: [
      { from: "site", to: "widget", label: "Loads" },
      { from: "widget", to: "backend", label: "Sends the message" },
      { from: "backend", to: "agent", label: "Asks for a reply in AI mode" },
      { from: "knowledge", to: "agent", label: "Gives the five best matches" },
      { from: "backend", to: "inbox", label: "Hands over in human mode" },
    ],
  },
  decisions: [
    {
      title: "Keep the widget in an iframe",
      choice:
        "A small script with no dependencies adds a launcher button and opens the chat in an iframe. The host page's styles can't break the chat, and the chat can't read the host page.",
      tradeoff:
        "The two sides can only talk by passing messages, so position, colours and opening all need their own small protocol.",
    },
    {
      title: "Hand over to a person when the plan runs out",
      choice:
        "Each AI reply is counted in the same database transaction that saves the visitor's message, so several visitors at once can't slip past the monthly limit. At the limit, the message is still saved and the conversation switches to the team.",
      tradeoff:
        "A reply is counted before it's written, so one that fails still uses up part of the allowance.",
    },
    {
      title: "Check every address the crawler visits",
      choice:
        "The crawler refuses private, local and cloud-internal addresses. It checks the address itself, what the domain resolves to, and every redirect along the way.",
      tradeoff:
        "Companies can't index a help site that lives on a private network.",
    },
  ],
  outcome:
    "A working product with a live demo: workspaces with admin and member roles, a knowledge base, a streaming chat widget with citations, a shared inbox with takeover, lead capture, and plans with usage limits. Automated tests cover separation between companies, roles, billing, the inbox and the widget.",
  nextSteps:
    "The crawler checks a domain's address and then fetches it as a separate step, so an address that changes in between could slip through. I would connect to the exact address that was checked. I would also give back the allowance when an AI reply fails.",
  screenshots: [],
  sources: [
    {
      claim: "Answers come from the company's own articles, documents and pages",
      file: "convex/agent.ts, convex/rag.ts",
    },
    { claim: "Built by one person (git history)", file: "git shortlog -sn" },
    {
      claim: "Each company's data is separate, and tested",
      file: "convex/lib/auth.ts, convex/__tests__/authz.test.ts",
    },
    {
      claim: "The widget is a dependency-free script that opens an iframe",
      file: "public/widget.js, app/embed/[workspaceId]/page.tsx",
    },
    {
      claim: "Replies are counted with the message, and the limit hands over to people",
      file: "convex/widget.ts (sendVisitorMessage), convex/lib/quota.ts",
    },
    {
      claim: "The crawler blocks private addresses, DNS results and redirects",
      file: "convex/lib/ssrf.ts, convex/crawlerNode.ts",
    },
    {
      claim: "The check and the fetch are separate steps",
      file: "convex/crawlerNode.ts (assertPublicDns, then fetch)",
    },
    {
      claim: "Only free models can be called",
      file: "convex/agent.ts (resolveFreeModel)",
    },
    {
      claim: "A teammate can take over, and replying switches to human mode",
      file: "convex/inbox.ts (toggleAiTakeover)",
    },
    {
      claim: "Please confirm: who it's for, and what you'd change",
      file: "Your view, not in the code",
    },
  ],
};
