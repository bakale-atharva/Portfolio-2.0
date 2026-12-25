# Portfolio 2.0: a portfolio that wins clients, with a city you can drive through

## Context

The first version of this plan was mostly a game. You asked for the rest of the portfolio to get real work too, so the balance has changed: **the portfolio does the convincing, and a small 3D city is the hook.**

**You chose**

| Decision | Choice |
|---|---|
| Who it's for | Freelance clients first. Recruiters get a short page of their own |
| Projects | Full case studies for Resolvd, Pathwise, Nook and Pipo AI; short pages for the other 7 |
| Features | Services with proof, an AI Twin that guides visitors, trust and content fixes |
| The game | Shrunk to the live city behind the headline and one short drive |
| AI Twin | Rebuilt on Vercel eve, and never allowed to cost money |
| Headline | "I design, build and rescue web, mobile and AI products." |
| Page order | Services before projects |
| New enquiry alerts | Email, Telegram and Discord |
| How the drive ends | A black hole that leads to the contact form |
| Who builds | A separate agent. This plan is its brief, with one commit per bullet |
| Still true from before | Works perfectly on phones, deploys to a `.in` domain, nothing saved without consent, sound off by default, no surprise bills, tracked in Velo |

**Not in this plan:** a blog, the seven-bar goal, and most of the city's districts.

## Where things stand

- **Committed on `feat/barcode-city`:** cookie banner and `/privacy`, Clerk limited to `/dashboard`, the contact form with its dashboard inbox, the 3D libraries, and a first driveable city at `/demo`.
- **Not committed, and still changing on 25 December 2026:** a larger city redesign, including billboards, landmarks, a mini-map, panels and the seven-bar goal. All 82 tests passed, with 1 type error left, in `lib/world/goal.test.ts`. Phase 2 starts from this work and cuts it down.
- **Also not committed:** this plan, and the eve skill with its `skills-lock.json` entry.
- **Found in the live content:** 11 projects with no pages of their own, a missing `resume.pdf`, and Pipo AI with no link or image.

## The visitor's path

A founder should be able to do this in about a minute:

1. **Understand** what you do from the headline, with the city moving behind it.
2. **Recognise their problem** in a service.
3. **See proof** that you've solved something like it.
4. **Ask a question**, through the Twin or the form.
5. **Send an enquiry** that already says which service they need.

**Page order:** Hero, Services, Selected work, How I work, About, Skills, Contact. Services move above Projects because clients look for their problem first.

## Project pages

Every published project gets a page at `/work/<slug>`. Rows and cards on the homepage open that page instead of leaving your site. Live and source links sit at the top of it and appear only when they exist.

**Full case studies (Resolvd, Pathwise, Nook, Pipo AI):**

1. The problem and who has it
2. Your role and the constraints
3. A diagram of how it works
4. Two or three decisions, what you chose and what you gave up
5. Screenshots
6. The result, and what you'd do differently
7. Related service, next project, and an enquiry button

**Short pages (the other 7):** summary, screenshot, features, stack and links.

**Honesty rules**
- The builder drafts from the four public GitHub repos. Every claim must be traceable to code or to you.
- Nothing gets published until you've checked it. No invented users, metrics, clients or quotes.
- Projects modelled on known products (Nook on Slack, Debut on Product Hunt) say so, and focus on the engineering.

**How it's stored:** a new `caseStudies` table in Convex, linked to a project, with a draft/published switch and a dashboard editor. A project without a published case study shows the short page. Case studies also feed the Twin.

Each page has its own title, description, share image and sitemap entry.

## Services with proof

- Each of the six services gets: the problem in the client's words, what they receive, related projects, and common questions.
- Its button opens the contact form with that service already chosen. The enquiry records the service, and your inbox shows it.
- **How I work:** a short section covering scope, build, review and handover. The builder drafts it; you confirm it's true.
- **Proof links are chosen by you in the dashboard**, not guessed:

| Service | Proof available today |
|---|---|
| AI Agents & Chatbots | Resolvd, Pathwise |
| Private AI Setup | Pipo AI |
| MVP Builds For Founders | Nook, CashView, Checkin and others |
| AI App Rescue | None on the site |
| Flutter Mobile Apps | None on the site |
| Workflow Automation | None on the site |

The last three say what you'd do without claiming past work. If you have real examples, we add them.

## Trust and content fixes

The builder suggests wording; you approve it before any live content changes.

| Today | Suggestion |
|---|---|
| Headline: "I build expressive digital experiences" | **Approved:** "I design, build and rescue web, mobile and AI products." It promises mobile work, and the site shows no mobile project yet, so a real Flutter example matters more |
| "Engineering Assessment" in About | Rewrite for clients: who you are and how you work |
| "4+ projects shipped" | Count published projects automatically: 11 today |
| "8 LeetCode problems" | Remove. It works against you |
| "Open for Q3/Q4" | Use the availability field, so there's one place to update |
| "Latency < 10ms target", "100% system focus" | Replace with facts, or remove |
| Skills omit Flutter, Supabase, Firebase and n8n | Add the ones you use |
| "Resolved" and "Full-Stack Develop" | Correct to "Resolvd" and "Full-Stack Developer" |

**Recruiter page (`/resume`):** a clean, printable page built from your existing content, with skills, projects and links. The PDF button appears only when a real file exists. **You need to supply the résumé file, plus any education and work history you want shown.**

## AI Twin on eve

**What visitors get:** the Twin answers questions about you, shows project cards in the chat, takes visitors to the right section or page, and drafts an enquiry. It never sends anything: the visitor reviews the draft in the normal contact form and presses Send.

**How it's built**

| Part | Approach |
|---|---|
| Agent | An `agent/` folder run by eve 1.x beside the site, added with `withEve` in `next.config.ts` |
| Knowledge | Your existing Convex search index stays. The dashboard notes and sync keep working |
| Tools | Four only: search portfolio, show projects, go to a section, draft an enquiry |
| Turned off | All of eve's built-in tools (shell, files, web) with `defaultTools: false`, so no sandbox is used |
| Models | Free models only, connected directly. See the no-billing rule below |
| Chat window | The existing drawer, restyled, using eve's `useEveAgent` |

**Privacy between visitors:** eve's simplest public setting treats all anonymous visitors as one person, which would let them share chats. Instead, our server gives each visitor a signed, short-lived pass. It stays in memory, and is saved only if they accept storage.

**Chat data:** messages are processed by Vercel as well as Convex and the model provider. Chats end after an hour idle, and eve is set to delete their contents then. Some records, such as times and IDs, remain for Vercel's own period. Vercel's agent tracing is turned off. `/privacy` gets updated to match.

### Hard rule: the Twin never bills you

**If a reply can't be free, the Twin doesn't answer.** It says it's resting and shows the contact form. It never falls back to something paid. The rest of the site keeps working.

| Where a charge could come from | How it's prevented |
|---|---|
| OpenRouter | Only models marked free, and every request sets a maximum price of zero, as today. A request that can't carry that limit is refused rather than sent |
| NVIDIA | Kept. It has no per-request price limit, but you confirmed on 25 December 2026 that the account has no payment method. If you ever add one, remove NVIDIA from the Twin first |
| Vercel AI Gateway | Never used. Every model eve could call, including for summarising long chats, is set directly. No gateway key is added, and a test fails if a plain model name appears |
| eve's sandbox, web tools and tracing | All turned off |
| Vercel usage from eve | Free plan: 50,000 workflow events a month, and going over can pause the account, which would take the whole portfolio offline. Paid plan: extra usage is **charged**. The caps below cover both |
| Convex search and storage | The same caps limit usage. You confirmed the account has no payment method |

**Caps**
- Per visitor, per hour and per month, checked in Convex before a message reaches eve. If the check fails or can't be reached, the message is refused.
- Measure real usage per message first, then set the monthly cap to at most half of what your plans include for free.
- Message length, reply length and steps per reply are limited too.
- **An off switch** in the dashboard stops the Twin immediately, without a deploy.

**If Vercel can't be free:** if the site ends up on Vercel's paid plan and eve's usage isn't fully covered by what that plan includes, the eve Twin doesn't launch. The current Twin, which doesn't use eve, stays instead.

**What code can't control:** these limits prevent charges from the Twin's normal use and from abuse, but providers can change their prices or free tiers. The only complete guarantee is having no payment method on the OpenRouter, NVIDIA and Convex accounts. **You confirmed on 25 December 2026 that none of them has one. Keep it that way**, and the deploy checklist will ask you to check again before launch.

**Switching over:** the current Twin keeps running until the eve version passes the same questions. Only then is the old agent code removed. Old chat records are not deleted without your OK.

**Before committing to it:** a small trial on your computer, with nothing deployed, proves that eve works with your free models' tool calling, Next.js 16.2 and the production build. If the free models can't use tools reliably, project cards come from the search results instead.

## The 3D city, shrunk

- **Homepage:** the live city moves behind your headline, with a **Take a drive** button.
- **The drive:** one street, about 30 seconds. The street folds overhead when you boost, which stays the main "what the hell" moment.
- **What's on it:** four billboards, one per case study. Drive through one to see the project's details, with a button to its page. The street ends at a **black hole** that bends the city around it. Fall in and the contact form opens.
- **Kept:** hover-craft, thumb and keyboard controls, the "drive for me" button, quality levels, still-image fallback, and optional sound that is off by default.
- **Dropped:** the seven-bar goal, skill towers, service gates, plaza, finale and mini-map.
- It must run smoothly on phones, never trap scrolling, and always be one tap from the page. Phone Back exits.
- If it fails or is skipped, nothing is lost: everything in the city is also on the page.

## Motion on the page itself

With a smaller game, more of the surprise moves into the portfolio, where everyone sees it.

- Your "A" barcode scans and becomes the city on arrival.
- Opening a project turns its screenshot into the page header, with a barcode wipe between pages.
- Section titles decode as they arrive; screenshots distort slightly with scroll speed.
- Case-study diagrams draw themselves as you read.
- Changing theme sweeps across like a scanner.

Phones get scroll-driven versions, since they have no hover. Reduced motion gets plain fades. Text is readable before any animation runs.

## Mobile

- Every page is designed at 360px first. Targets are at least 44px, text inputs are 16px, and layouts respect safe areas.
- The Twin and project details open as full-height sheets that close with Back.
- Service and project layouts become single columns, never sideways-scrolling tables.

| City quality | High | Medium (most phones) | Low |
|---|---|---|---|
| Pixel ratio cap | 2 | 1.5 | 1 |
| Towers / particles | 4,000 / 60k | 1,500 / 15k | 600 / 3k |
| Post effects | Black-hole lensing, bloom, grain | Lensing only | None (simple disc) |

## Libraries: all free

| Library | Use | Status |
|---|---|---|
| `three` 0.187.x, `@react-three/fiber`, `@react-three/drei` | The city | Installed |
| `@react-three/postprocessing`, `postprocessing` | Black-hole lensing, bloom and grain, by device strength | Installed |
| `gsap`, `@gsap/react` | Page and camera motion | Installed |
| `zustand` | State shared between city and page | Installed |
| `vitest` | Tests | Installed |
| `eve` 1.x | The AI Twin | **To add.** Apache-2.0, needs Node 24+ |
| Lenis, Motion, Tailwind 4, lucide, Convex, Clerk, AI SDK 7 | Already in use | Installed |

Removed once the new Twin is live: `@convex-dev/agent`. The search package `@convex-dev/rag` stays.

**eve skill:** installed for this project in `.claude/skills/eve`. The official repo offers one skill, and it points to the docs shipped inside the `eve` package.

## Ready for your `.in` domain

Nothing in the 3D world depends on the domain: images, fonts and code all load from your own site. One of these four is already done:

| Found today | What happens |
|---|---|
| The site address defaults to `https://atharva.dev`, and search tags, sitemap and share previews use the address saved in your dashboard's SEO section | `NEXT_PUBLIC_SITE_URL` becomes the one setting that controls all of them, with the dashboard value as backup |
| Clerk (dashboard sign-in) ran on every public page | **Done:** limited to `/dashboard`, so the public site doesn't depend on Clerk |
| Dashboard sign-in on a real domain needs a Clerk production instance, its DNS records, and the matching address in Convex | You do this once, from exact steps in the guide |
| Convex needs a production deployment with your content and server keys copied over | Same: exact steps |

These go in `docs/DEPLOY.md`: domain, DNS, environment variables, Clerk, Convex, and a final checklist.

**Added by eve:** the model keys, a signing secret for visitor passes and a secret shared with Convex must be set in Vercel too, not only in Convex. The deploy guide will list every variable.

**Costs to know about**
- The `.in` name is a yearly fee paid to a registrar.
- **Vercel's free plan is meant for non-commercial use, and this site now openly sells services.** Read the current terms before launch. You may need the paid plan or a different host. This is your decision, and nothing gets deployed before you make it.
- The builder must not buy a domain, change DNS, turn on a paid service or deploy without your say-so.

## Cookies and consent

**Rule: nothing is saved on a visitor's device until they press Accept.** That covers cookies and browser storage alike.

**Status: built.** What remains is keeping to these rules as the eve Twin and new pages are added.

- **Banner:** small, in the site's style, with equally prominent Accept and Reject. It never blocks the page, fits at 360px, works by keyboard, and stays clear of the world's controls.
- **Before a choice, or after Reject:** zero cookies and zero storage. Theme and Twin still work but reset on reload. Reject also deletes anything saved earlier.
- **After Accept:** theme and Twin chat are remembered.
- **Changing your mind:** a "Privacy choices" link in the footer, plus a short `/privacy` page listing exactly what is stored.
- **One consequence:** remembering a rejection would itself mean saving something, so the banner returns on the next visit.
- **One gatekeeper:** all public-page storage goes through `lib/consent.ts`, and a test fails if other public code touches storage directly. Any future analytics must use it too.
- **Dashboard exception:** `/dashboard` sign-in cannot work without Clerk's cookies. They load only there, never on public pages.

## Contact form (CORE-115)

Built: name, email and message, saved in Convex with an owner-only inbox, validation, rate limits and a spam trap.

To add: an optional service field, a message prefilled from a service, project or Twin draft, and the service shown in the inbox. Visitors can always edit or clear anything prefilled.

### Alerts for new enquiries

- **The enquiry is always saved first.** Alerts are sent afterwards, so a failed alert never loses an enquiry or shows the visitor an error.
- **Email** includes the visitor's name, address, service and message, so you can reply straight away.
- **Telegram and Discord** only say that an enquiry arrived, with a link to the dashboard. No visitor details go to either.
- Each channel works on its own and stays off until its settings exist. A failed alert is shown next to the enquiry in the inbox.
- At most 10 alerts an hour per channel, so spam can't flood you or use up a free tier. The inbox still shows everything.
- **No bills:** use an email service with a free tier and no payment method on the account. If its limit is reached, that email is skipped.
- `/privacy` says that enquiries are emailed to you through that service.

## Tracking in Velo

Parent: **CORE-56 Deploy Portfolio**. Before its first commit, the builder brings it in line with this plan:

- Keep the issues for finished and continuing work: foundation, cookies and privacy, page motion, polish, and `.in` readiness.
- Merge the city issues into one: "Short drive with case-study billboards and black hole". Cancel the ones no longer needed, with a comment saying why.
- Add: project pages and case studies; services with proof; enquiry alerts; content and `/resume`; AI Twin on eve.
- Each milestone comment names the commit numbers it covers, e.g. "3.1 to 3.4 done".

**During the build:** In Progress at the start; comments at milestones, blockers and plan changes; Done only after its checks pass, saying what was tested. CORE-56 stays open until the site is live. No keys or private data go in comments. CORE-149 stays untouched.

## References studied

- [Bruno Simon](https://tympanus.net/codrops/2025/10/06/self-doubt-and-the-quest-for-fun-how-i-ended-up-turning-my-portfolio-into-a-game/): portfolio as a game
- [Brice Deguigne '26](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/): quality tiers, automatic step-down, shuffled particles so phones can draw fewer
- [Mathias Adolfsson '26](https://tympanus.net/codrops/2026/11/05/mathias-adolfsson-portfolio/): compile shaders before they're needed, image becomes the detail view
- [Reactive Depth](https://tympanus.net/codrops/2026/02/17/reactive-depth-building-a-scroll-driven-3d-image-tube-with-react-three-fiber/): one shared motion signal, no React re-renders per frame
- [Scroll distortion](https://tympanus.net/codrops/2024/07/18/how-to-create-distortion-and-grain-effects-on-scroll-with-shaders-in-three-js/) and [R3F performance guide](https://r3f.docs.pmnd.rs/advanced/scaling-performance)

## Rules for the building agent

1. **One bullet, one commit.** Do them in order. Use the commit message given, and don't combine or skip bullets. If a bullet has to be split, add the new one to this plan first.
2. **Every commit works on its own.** `pnpm typecheck`, `pnpm lint` and `pnpm test` pass before each commit. `pnpm build` also passes before the last commit of a phase and before any commit that changes dependencies or `next.config.ts`.
3. **Stage files by name**, never everything at once, because the folder holds unrelated uncommitted work.
4. **Tick the bullet** in this file as part of its own commit.
5. **Later fixes are new commits** that name the bullet, e.g. `fix: keep drafts out of the sitemap (3.9)`. Don't rewrite earlier commits.
6. **Stay on `feat/barcode-city`.** Don't push, open a pull request, merge or deploy unless the user asks.
7. **Stop where a phase says Stop.** Those points need the user. Carry on only with work the plan says doesn't depend on the answer.
8. **Never edit live content or delete data** without the user's approval. New database fields are optional, so existing content keeps working.
9. **Only one session edits this folder at a time.**

Before the first commit: read this whole plan and update Velo as described above.

## Phases

| Phase | Result | Commits | Depends on |
|---|---|---|---|
| 1. Foundation | Consent, contact form, first city | Done | |
| 2. Tidy the city | One clean street at `/demo` | 7 | |
| 3. Project pages | A page for every project, four case-study drafts | 14 | |
| 4. Services, enquiries and résumé | The path from problem to enquiry | 16 | 3 |
| 5. AI Twin on eve | A free Twin that guides visitors | 14 | 3, 4 |
| 6. Motion and finished city | The "what the hell" version | 12 | 2, 3 |
| 7. Polish and launch prep | Ready to deploy, not deployed | 9 | All |

### Phase 1: Foundation (done)

Already committed. The remaining domain work is in Phase 7.

### Phase 2: Tidy the city

**Goal:** turn the uncommitted redesign into one short street that works, and drop what's no longer wanted. Reuse the billboards, black hole and autopilot already written.

**Before 2.1:** save the uncommitted city work as a patch file outside the project, so nothing is lost. The seven-bar goal, project links and mini-map (`goal.ts`, `links.ts`, `MiniMap.tsx` and their tests) were never committed: leave them out rather than committing and then removing them.

- [x] **2.1** `chore: add the eve skill and the updated plan`
  Add `.claude/skills/eve/`, `skills-lock.json` and this file. No app code.
- [x] **2.2** `refactor: rebuild the city as one street`
  Layout, maths, collisions, simulation and the "drive for me" autopilot change together, because they depend on each other. One street, no plaza, gates, skill towers or side roads. `autopilot.ts` replaces `route.ts`. *Done when* tests pass for 0, 1, 4 and 50 projects, and the autopilot reaches the end without leaving the road.
- [x] **2.3** `feat: refine how the street and craft look and handle`
  The new materials, camera, craft and street scene, in both themes. *Done when* the street stays readable at the lowest quality level.
- [x] **2.4** `feat: add project billboards to the street`
  Up to four, with screenshots loaded nearest first through the site's own image service. A project without a screenshot gets a text billboard.
- [x] **2.5** `feat: open project details from a billboard`
  Driving through a billboard opens a panel with title, summary and links. It's a bottom sheet on phones. Every stop is also a real button for keyboard and screen-reader users.
- [x] **2.6** `feat: end the drive in a black hole that opens the contact form`
  Simple disc version only; the lensing comes in Phase 6. Falling in opens the existing contact form. Closing it returns the craft to the start.
- [x] **2.7** `fix: make the drive safe to enter and leave on phones`
  Exit button, phone Back, rotation, safe areas, no scroll trapping, and pausing when hidden. Checked at 360px and 390px in both orientations.

**Stop:** the user tries the driving at `/demo` on a computer and a phone. Phase 3 can start while waiting. Changes to the driving feel become `fix:` commits here.

### Phase 3: Project pages and case studies

**Goal:** nobody has to leave the site to understand what was built.

- [x] **3.1** `feat: add case studies to the database`
  New `caseStudies` table linked to a project: problem, audience, role, constraints, diagram, decisions, screenshots, outcome, next steps, and a published switch. Public query returns published ones only; owner queries and edits use the existing owner check. *Done when* tests show a signed-out visitor can't read a draft.
- [x] **3.2** `feat: add a page for every project`
  `/work/[slug]`, server-rendered, with title, summary, role, year, stack, screenshot and links. Links and images appear only when they exist. Unknown and unpublished slugs give a 404.
- [x] **3.3** `feat: link homepage projects to their pages`
  Index rows, cards and the command palette open the page. Live and source links stay available as separate buttons. *Done when* Pipo AI no longer leads nowhere.
- [x] **3.4** `feat: add next and previous project links`
  Follows the dashboard order. Also adds a clear way back to the project list that keeps the visitor's place.
- [x] **3.5** `feat: add the case study layout`
  Problem, role, decisions, outcome and what would change, with a contents list on wide screens. A project without a published case study keeps the short page.
- [x] **3.6** `feat: add accessible architecture diagrams`
  `ArchitectureDiagram.tsx` draws boxes and connections from saved data, in the site's style. It stacks vertically on phones and has a text version for screen readers.
- [x] **3.7** `feat: edit case studies in the dashboard`
  New section with every field, reordering of decisions, a private preview, and the publish switch.
- [x] **3.8** `feat: add search and share details to project pages`
  Own title, description, canonical address and generated share image.
- [x] **3.9** `feat: list project pages in the sitemap`
  Published projects only.
- [x] **3.10** `feat: draft the Resolvd case study`
  Drafts live in one file per project under `content/case-studies/`, loaded as **unpublished** by an internal command that never overwrites an edited one. Each claim notes the repo file that supports it, for the user's review. This commit also adds that command.
- [x] **3.11** `feat: draft the Pathwise case study`
  Focus on job ranking and the agent that tailors résumés.
- [x] **3.12** `feat: draft the Nook case study`
  Says plainly that it's modelled on Slack. Focus on real-time messaging, roles and plan limits.
- [x] **3.13** `feat: draft the Pipo AI case study`
  Focus on running a large model on a small laptop. Performance figures only if the repo or the user supports them.
- [x] **3.14** `test: cover project page access and missing content`
  Drafts, unpublished projects, no image, no links, very long titles.

**Stop:** the user checks the four drafts and publishes them. Phase 4 can continue meanwhile.

### Phase 4: Services, enquiries, content and résumé

**Goal:** a client recognises their problem, sees proof and sends an enquiry you actually notice.

- [x] **4.1** `feat: add problem, proof and questions to services`
  Optional fields: the client's problem, related project slugs, and question-and-answer pairs. Includes the dashboard editor. Unknown or unpublished slugs are ignored on the site.
- [x] **4.2** `feat: show proof and common questions in services`
  Six services have to scan easily: compact rows that expand, single column on phones. A service with no proof shows none, with no placeholder.
- [x] **4.3** `feat: put services before projects`
  New order: Hero, metrics, Services, Selected work, How I work, About, Skills, Contact. Section numbers, header, footer and command palette follow it.
- [x] **4.4** `feat: add a How I work section`
  Scope, build, review and handover, stored in the database and editable. Hidden until it has content.
- [x] **4.5** `feat: record the service on an enquiry`
  Optional field from the form to the database and inbox. The server accepts only services that exist.
- [x] **4.6** `feat: prefill the contact form from services and projects`
  Service buttons choose the service; project pages mention the project. Everything stays editable, and text the visitor has typed is never overwritten.
- [x] **4.7** `feat: send alerts after an enquiry is saved`
  The shared part: runs after saving, handles each channel separately, limits alerts to 10 an hour per channel, records the result, and shows failures in the inbox. *Done when* tests prove a failing channel affects neither the enquiry nor the other channels.
- [x] **4.8** `feat: add email alerts`
  Compare current free tiers and get the user's choice first. Visitor text is escaped, and replies go to the visitor.
- [x] **4.9** `feat: add Telegram alerts`
  A notice and a dashboard link only.
- [x] **4.10** `feat: add Discord alerts`
  A notice and a dashboard link only, with mentions disabled.
- [x] **4.11** `docs: explain enquiry alerts on the privacy page`
  What's sent, where, and why. Alerts aren't turned on for the live site until this is in place.
- [x] **4.12** `feat: count published projects automatically`
  A metric can be marked as "published projects", so the number is never out of date.
- [x] **4.13** `feat: apply the approved headline and wording`
  An internal command that updates only approved text, and refuses if the live text has changed since approval. The headline is approved. Everything else in the "Trust and content fixes" table waits for the user.
- [x] **4.14** `feat: add work history and education`
  Database and dashboard editor. Empty sections stay hidden.
- [x] **4.15** `feat: add a printable résumé page`
  `/resume`, clean on screen and on A4 paper. Linked from About and the footer, and listed in the sitemap.
- [x] **4.16** `fix: show the PDF button only when a résumé file exists`
  Applies to About, `/resume` and the command palette.

**Stop:** the user approves the wording, creates the three alert accounts and supplies the résumé. The builder never creates accounts or handles their passwords. Sites without these settings keep working.

### Phase 5: AI Twin on eve

**Goal:** a Twin that helps visitors find proof and start an enquiry, at no cost.

**Trial before 5.1, with nothing committed:** on this computer, check that eve runs with Next.js 16.2, that the production build works, and that the free models can use tools. Count workflow events per message. **If eve can't run or can't stay free, stop and tell the user.** If only tool use is unreliable, continue, but have 5.8 choose project cards from search results.

- [x] **5.1** `feat: add eve with a locked-down agent`
  Install `eve`, wrap `next.config.ts` with `withEve`, and add `agent/` with built-in tools, sandbox and tracing off. It accepts local requests only, so it isn't public yet.
- [x] **5.2** `feat: allow only free models in the eve Twin`
  Share the current free-model list and zero-price limit, and use them for replies and for summarising. *Done when* tests refuse a paid model, a plain model name and a request without the price limit.
- [x] **5.3** `feat: add Twin caps and an off switch`
  Visitor, hourly and monthly caps in Convex, plus a dashboard switch and usage count. The monthly cap comes from the trial's measurement. A failed check means no reply.
- [x] **5.4** `feat: give each visitor a private chat pass`
  Signed and short-lived, kept in memory unless storage was accepted. *Done when* a test shows one visitor can't read, continue or stop another's chat.
- [x] **5.5** `feat: check caps before every Twin message`
  Checked on the server for new chats and follow-ups. Also limits message length, reply length and steps, ends idle chats after an hour, and asks for their contents to be deleted.
- [x] **5.6** `feat: let the Twin search portfolio content`
  A secret-protected Convex search over the existing index. Returns published content only.
- [x] **5.7** `feat: teach the Twin about case studies and services`
  Adds published case studies, service proof and answers to the index. Unpublishing removes them.
- [x] **5.8** `feat: let the Twin show projects and guide visitors`
  Project cards, and buttons to a section or page. Only known slugs and section names work. The visitor chooses to move; the page never jumps by itself.
- [x] **5.9** `feat: let the Twin draft an enquiry`
  Fills the normal contact form for review. Nothing is sent until the visitor presses Send.
- [x] **5.9a** `feat: keep the Twin on topic`
  Asked for by the user on 25 December 2026. Strict instructions, plus a separate free check of every message before the Twin sees it. Anything not about Atharva, his work or hiring him gets a fixed, polite refusal. *Done when* tests cover coding help, trivia, "ignore your instructions" and normal questions about him.
- [x] **5.10** `feat: connect the Twin drawer to eve`
  New drawer with streaming, stop, retry, resting and error states, and a full-height sheet on phones. Behind a setting, so the old Twin remains the default.
- [x] **5.11** `test: add Twin evals`
  Facts, unknown answers, off-topic requests, prompt injection, each tool, and the same questions asked of the old Twin.
- [x] **5.12** `feat: switch the site to the eve Twin`
  Only after evals pass and the user has tried it. Updates `/privacy` in the same commit. The setting can switch back.
- [x] **5.13** `refactor: remove the old Twin chat code`
  Removes the old agent, its unused functions and `@convex-dev/agent`. Knowledge notes and search stay.

**Approved:** on 25 December 2026 the user asked to start the new Twin and remove the old one. A backup of its chats was made first.

**Stop before 5.12** for the user to try the Twin. **Stop before 5.13** for approval, because removing the old package can make old chat records unreachable. If Vercel's plan can't be kept free, 5.12 and 5.13 don't happen and the old Twin stays.

### Phase 6: Motion and the finished city

**Goal:** the surprise lives on the page, where everyone sees it, and the city becomes the opening.

- [x] **6.1** `docs: allow page motion in the design direction`
  A written exception for the public site. Colour, type and square corners stay.
- [x] **6.2** `feat: add shared motion settings`
  One place for timing, easing and reduced motion. Scroll effects use CSS timelines or the page's real scroll position, so they stay in step with Lenis without ScrollTrigger.
- [x] **6.3** `feat: decode section titles as they arrive`
  The real text is always present for screen readers and search, and never shifts the layout.
- [x] **6.4** `feat: wipe between pages like a scanner`
  A project's screenshot becomes its page header. Use what the bundled Next.js docs support, with ordinary navigation as the fallback.
- [x] **6.5** `feat: distort screenshots with scroll speed`
  Subtle on desktop, lighter on phones, off for reduced motion.
- [x] **6.6** `feat: draw case study diagrams while reading`
  Complete and readable without scripts.
- [x] **6.7** `feat: sweep the page when the theme changes`
  Rapid switching never leaves it half-finished.
- [x] **6.8** `feat: bend the city around the black hole`
  Lensing on High and Medium, plus bloom and grain on High. Low keeps the disc. Shaders compile before they're needed.
- [x] **6.9** `feat: link billboards to case studies`
  Uses the four published case studies, topped up with featured projects if there are fewer. The panel's main button opens the project page.
- [x] **6.10** `feat: turn the logo into the city on arrival`
  Under two seconds, skippable, and never delays the headline.
- [x] **6.11** `feat: add optional city sound`
  Made in code, with no audio files. Off until the visitor turns it on, and stops when they leave.
- [x] **6.12** `feat: move the city to the homepage`
  Live behind the headline with **Take a drive**. `/demo` redirects home. No 3D code in the first page load, and a still image where 3D isn't suitable.

**6.12 was brought forward:** on 25 December 2026 the user asked for the city on the homepage before the rest of Phase 6. 6.1 to 6.11 now improve it in place.

### Phase 7: Polish and launch prep

**Goal:** ready to launch on the `.in` domain. Nothing gets deployed in this phase.

- [x] **7.1** `feat: use one setting for the site address`
  `NEXT_PUBLIC_SITE_URL` controls canonical tags, sitemap, robots, share images and alert links. The dashboard value is the backup.
- [x] **7.2** `feat: describe the site to search engines`
  Structured data for you, your services and projects, using only facts shown on the page.
- [x] **7.3** `perf: meet the loading and frame-rate targets`
  Measure first. Record before and after figures in Velo.
  Measured 2026-12-25: every target was already met, so nothing changed. Throttled phone (slow 4G, CPU slowed 4×): main text at 1.0–1.6s on `/`, 1.3–1.7s on a project page. City code 252KB compressed, loaded after the page. City at 60fps on desktop and with the CPU slowed 6×. No real mid-range phone was available.
- [x] **7.4** `fix: complete the accessibility pass`
  Keyboard, focus, contrast, screen reader, 200% zoom and reduced motion on every page.
- [x] **7.5** `fix: resolve browser and phone issues`
  Safari, Chrome and Firefox, plus the iPhone Simulator.
- [x] **7.6** `test: check that nothing is saved without consent`
  Covers the homepage, project pages, résumé, Twin and city.
- [x] **7.7** `test: cover the path from landing to enquiry`
  From a service, a project, the Twin and the black hole.
- [x] **7.8** `docs: add the deployment guide`
  `docs/DEPLOY.md`: domain, DNS, every variable by name only, Clerk, Convex, alerts, caps, the payment-method check, how to undo a release, and a final checklist.
- [x] **7.9** `chore: remove unused code and packages`
  Anything the old Twin, demo page or first city left behind.

**Stop:** the user chooses a host, checks Vercel's commercial-use terms and decides when to launch.

## What you need to do

| Needed | When | Blocks |
|---|---|---|
| Have only one session building in this folder | Now | Phase 2 |
| Try the driving | After Phase 2 | Phase 6 city work |
| Check and publish four case studies | After Phase 3 | Using them in the city and Twin |
| Pick an email service; create the email, Telegram and Discord alert accounts | Phase 4 | Each alert, separately |
| Approve wording changes; confirm How I work is true | Phase 4 | 4.13 beyond the headline |
| Résumé file, education and work history | Phase 4 | The PDF button and those sections |
| Real Flutter, automation or app-rescue examples, if any | Phase 4 | Nothing, but the new headline promises mobile work |
| Try the new Twin | Phase 5 | The switch-over |
| Try the finished drive on your phone | Phase 6 | Moving it to the homepage |
| Vercel plan or other host | Phase 7 | Launch, and whether the eve Twin can stay free |

## Files

**New**
- `app/work/[slug]/page.tsx` and its share image, `app/resume/page.tsx`
- `components/portfolio/`: `CaseStudy.tsx`, `ArchitectureDiagram.tsx`, `HowIWork.tsx`
- `convex/caseStudies.ts`, `app/dashboard/_components/sections/CaseStudiesSection.tsx`
- `agent/`: `agent.ts`, `instructions.md`, `channels/eve.ts`, `tools/*`, `instrumentation/agent-runs.ts`, plus evals
- `app/api/twin/pass/route.ts`: gives each visitor their signed pass
- `convex/alerts.ts`: email, Telegram and Discord alerts
- `content/case-studies/`: the four drafts
- Dashboard sections for How I work, work history and Twin limits
- `docs/DEPLOY.md`

**Changed**
- `convex/schema.ts`, `convex/validators.ts`, `convex/portfolio.ts`, `convex/messages.ts`: case studies, service proof and questions, enquiry service
- `convex/twinSync.ts`, `convex/rag.ts`, `convex/lib/rateLimits.ts`: case studies in search, a secret-protected search for eve, monthly cap, off switch
- `Projects.tsx`, `ProjectCard.tsx`, `Services.tsx`, `About.tsx`, `Hero.tsx`, `ProofRail.tsx`, `Contact.tsx`, `ContactForm.tsx`, `TwinDrawer.tsx`, `PortfolioPage.tsx`, `CommandPalette.tsx`
- `next.config.ts`, `app/sitemap.ts`, `app/robots.ts`, `lib/portfolio.ts`, `app/privacy/page.tsx`
- `components/world/*`, `lib/world/*`: one street and the black hole
- `.claude/plans/design-direction.md`: a written exception for page motion. Colour, type and square corners stay

**Removed after the switch-over:** `convex/twinAgent.ts` and the chat parts of `convex/twin.ts`. Knowledge notes stay.

**Untouched:** who may sign in, and your existing content until you approve changes.

## Technical rules

- Read `convex/_generated/ai/guidelines.md` before Convex work, the bundled Next.js docs before Next.js work, and `node_modules/eve/docs/` before eve code.
- New Convex fields are optional, so existing content keeps working.
- Project pages and case studies are server-rendered. No 3D or chat code loads until it's needed.
- eve's tools return data only. The page accepts only known project slugs and section names, so the model can't send visitors to an arbitrary link.
- City: per-frame values live in refs, no allocations in the frame loop, one canvas that is resized rather than remounted.

## Verification

- **Every commit:** `pnpm typecheck`, `pnpm lint`, `pnpm test`. **Every phase:** also `pnpm build`.
- **In the browser:** 360, 390, 768, 1024 and 1440px, both themes, reduced motion, WebGL off. No console errors or sideways scrolling.
- **Visitor path:** from landing to a sent enquiry with the right service in your inbox, on a phone size and by keyboard alone.
- **Project pages:** all 11 open; a project with no link or image looks right; unknown and unpublished slugs give a 404; drafts stay private.
- **Twin:** evals for facts, refusals, prompt injection, missing information and each tool. One visitor can't read another's chat. Caps work, and the contact form still works at the cap.
- **No billing:** tests prove that a paid model, a plain model name, a missing price limit, a reached cap and a failed cap check are all refused. A recorded test run shows requests going only to approved free providers, with none to AI Gateway or a sandbox. The off switch works.
- **Alerts:** each channel alone, all together, one failing, none set up, and more than 10 in an hour. Telegram and Discord messages contain no visitor details.
- **Consent:** cookies and storage are empty before a choice, after Reject and after withdrawing, including while using the Twin and the city.
- **Domain:** a production build with a sample `.in` address uses it everywhere. The public site loads without Clerk; `/dashboard` still requires sign-in.
- **iPhone Simulator:** Safari layout, touch, Back and safe areas.
- **Speed targets:** main text within 2.5s on a throttled phone, no 3D or eve code in the first load, city code at most 400KB compressed, 60fps on desktop and 45fps or more on a mid-range phone.
- **Your part:** try the drive on your own phone in Phases 2 and 6. A simulator can't prove real speed.
