import type { CaseStudyDraft } from "./types";

export const nook: CaseStudyDraft = {
  slug: "nook",
  problem:
    "Nook is a team chat app modelled on Slack. I didn't set out to replace it. I built it to work through the hard parts of that kind of product: messages that appear for everyone at once, several companies on one system, roles that decide who can do what, and paid plans that really unlock features.\n\nEach of those is simple alone. The difficulty is making them agree, so that a private channel stays private and a free plan stays limited even when someone calls the server directly.",
  audience:
    "A practice project. The same foundations apply to any product where companies sign up, invite their team and pay for more.",
  role: "Design, frontend and backend. I built the messaging, the permission checks and the plan limits.",
  constraints: [
    "Every rule has to hold on the server. Hiding a button isn't security.",
    "One company must never see another's channels, or learn that they exist.",
    "Roles and plans live in Clerk while messages live in Convex, so the two have to stay in step.",
    "Plan limits must apply to data that already exists, not only to new messages.",
  ],
  diagram: {
    caption: "What happens between pressing Send and everyone seeing the message.",
    nodes: [
      {
        id: "browser",
        label: "Browser",
        detail: "Sends the message with a session token",
      },
      {
        id: "clerk",
        label: "Clerk",
        detail: "Sign-in, companies, roles and plans",
      },
      {
        id: "checks",
        label: "Permission checks",
        detail: "Company, role, plan, then channel membership",
      },
      {
        id: "database",
        label: "Convex database",
        detail: "Channels, messages and read positions",
      },
      {
        id: "members",
        label: "Everyone in the channel",
        detail: "Their screens update by themselves",
      },
    ],
    links: [
      { from: "clerk", to: "browser", label: "Signed token with role and plan" },
      { from: "browser", to: "checks", label: "Message and token" },
      { from: "checks", to: "database", label: "Saves if allowed" },
      { from: "database", to: "members", label: "Live update" },
      { from: "clerk", to: "database", label: "Names and members, for display" },
    ],
  },
  decisions: [
    {
      title: "Trust the signed token, not a copy",
      choice:
        "Clerk puts each person's company, role and plan features in a signed token, and every server function decides from that. The database keeps a copy of names and members, but only to display them.",
      tradeoff:
        "Someone who upgrades needs a fresh token before the new features unlock, so the app reloads their session after checkout.",
    },
    {
      title: "Limit free history inside the query",
      choice:
        "On the free plan, the server works out where the latest 30 messages begin and never reads past that point. Older messages aren't sent to the browser at all, and nothing is deleted, so upgrading brings them back.",
      tradeoff:
        "Free channels need an extra read to find that point each time messages load.",
    },
    {
      title: "Keep direct messages private from admins",
      choice:
        "Admins can open private channels, but direct messages are limited to the two people in them. Anyone else gets \"not found\", so even the conversation's existence stays hidden.",
      tradeoff:
        "Admins can't moderate direct messages. A company that must review them would need a separate, visible process.",
    },
  ],
  outcome:
    "A working app with a live demo: channels, threads, reactions, mentions, image uploads, typing indicators, unread counts, direct messages, and free and paid plans. Automated tests cover permissions, channels, threads, reactions, mentions and the sync with Clerk.",
  nextSteps:
    "A cancelled subscription doesn't yet reset the plan shown in the app, because that event isn't handled. I'd fix that first, then add message search.",
  screenshots: [],
  sources: [
    {
      claim: "Modelled on Slack",
      file: "README.md (\"Slack-style chat app\")",
    },
    {
      claim: "Built by one person",
      file: "GitHub contributors list",
    },
    {
      claim: "Decisions come from the signed token, and the database copy is for display",
      file: "convex/lib/auth.ts, README.md (Architecture)",
    },
    {
      claim: "Free history stops at 30 messages inside the query",
      file: "convex/messages.ts (list), convex/lib/constants.ts",
    },
    {
      claim: "Direct messages are closed to admins and answer \"not found\"",
      file: "convex/lib/channelAccess.ts (assertCanViewChannel)",
    },
    {
      claim: "Direct messages have two people. The README says groups too, but the code allows only two",
      file: "convex/lib/constants.ts (DM_MEMBER_COUNT)",
    },
    {
      claim: "The session reloads after an upgrade",
      file: "hooks/use-workspace-sync.ts",
    },
    {
      claim: "Typing indicators and unread counts",
      file: "convex/typing.ts, convex/lib/sidebar.ts",
    },
    {
      claim: "Automated tests",
      file: "convex/*.test.ts, lib/mentions.test.ts",
    },
    {
      claim: "Cancelling doesn't reset the plan shown",
      file: "README.md (Known gap), convex/clerkSync.ts",
    },
    {
      claim: "Please check: the README says the signed-in flow was never tested by hand from start to finish",
      file: "README.md (Verifying the app yourself)",
    },
    {
      claim: "Please confirm: why you built it, and what you'd change",
      file: "Your view, not in the code",
    },
  ],
};
