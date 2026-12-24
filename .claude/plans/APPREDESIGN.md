# Portfolio 2.0: Barcode City, a playable 3D world

## Context

The portfolio is clean but quiet: strict black and white, 4px fades, no 3D. You want visitors to think "what the hell is going on here?", without it costing you anything. It must also deploy cleanly to a `.in` domain, store nothing on a visitor's device without consent, and be tracked in Velo as it progresses.

**You chose:** a playable 3D world; wild but still usable; sound that is off by default; and it must scale down to mobile perfectly.

**My calls (you didn't pick these, so change any you dislike):**

| Choice | Pick | Why |
|---|---|---|
| Player | Hover-craft shaped from your "A" barcode mark | A car would read as a copy of Bruno Simon's site |
| Look | Barcode city: black void, white hairline towers | Extends your brand. Built in code, so no 3D models to download |
| First view | Live city behind your headline, with an **Enter the world** button | Text loads at once, so recruiters, Google and weak phones still work |

Scrolling still gives the normal portfolio. The world and the page read the same Convex content, so dashboard edits update both.

## What the game is for

**Its job: get a visitor to remember you, see your best work and contact you.** Anything that doesn't serve that gets cut.

**The goal, about two minutes:** your "A" logo starts broken into seven bars. Visitors earn each one by discovering something about you.

| Bars | What the visitor does | What they learn |
|---|---|---|
| 3 | Fly through any three project billboards | What you built, your role, the live link |
| 1 | Hit a skill tower; projects using that skill light up across the city | Skills backed by real work |
| 1 | Pass through a service gate | What they can hire you for |
| 1 | Reach the plaza | Who you are, résumé, AI Twin |
| 1 | Reach the black hole | How to contact you |

**The payoff:** completing the logo inverts the whole world and opens the contact form, with the projects they explored listed in the message. They can edit or remove that before sending.

**Rules**
- No scores, lives, timers or losing. Nothing is locked: the black hole opens the contact form at any time, and the page is always one tap away.
- The Tour button can complete the whole goal without steering.
- Progress lives in memory only, so it needs no storage or consent.
- If there are fewer than three projects, or a section is empty, the goal shrinks to what exists, so it can always be finished.
- The normal page must be excellent on its own, because many recruiters will never play.

## The experience

1. **Arrival.** Your barcode logo scans, shatters, and its bars fly out to become the city. The headline is readable throughout.
2. **Enter.** The page falls away and the camera dives to street level behind your craft.
3. **The city folds.** Boost, and the street ahead bends up and over your head, Inception-style. This is the main "what the hell" moment. It is a vertex shader, so it is cheap on phones.
4. **Work Avenue.** Each published project is a giant billboard, and screenshots are the world's only colour. Drive into one: it bursts into pixels, you fly through, and the project card opens with live and source links.
5. **Service Gates.** One gate per service. Passing through unfolds what you deliver.
6. **Skill Field.** One tower per skill, grouped by discipline. Ram one and it scatters, the billboards of projects using that skill light up with a path to them, then it rebuilds behind you. Links come from each project's real technologies list; a skill with no matching project says nothing rather than inventing one.
7. **Signal Plaza.** About, metrics and résumé, plus a terminal that opens your existing AI Twin.
8. **The black hole.** Contact. It bends the city's light around it. Fall in to reach the contact form, email and socials, then get spat out at the start.
9. **The finale.** The seventh bar completes your "A", the entire world inverts, and the contact form opens.

Light theme is the exact inversion: white void, black lines.

## Mobile: built first-class, tested in every phase

- **Controls:** drag anywhere for a floating joystick; the craft accelerates by itself; one boost button. Playable with one thumb.
- **Tour button:** autopilot flies to the next stop, for anyone who doesn't want to steer. Also on desktop.
- **Portrait first:** wider, higher camera and larger billboards in portrait. Landscape also works. Layout uses `dvh` and safe-area insets. Targets are at least 44px. Project details open as a bottom sheet.
- **Never traps scrolling:** the city behind the headline ignores touch until you tap Enter. Exit and the phone's Back button both return to the page.
- **Three quality tiers**, chosen from device hints, then stepped down automatically if frames drop:

| | High | Medium (most phones) | Low |
|---|---|---|---|
| Pixel ratio cap | 2 | 1.5 | 1 |
| Towers / particles | 4,000 / 60k | 1,500 / 15k | 600 / 3k |
| Post effects | Lensing, bloom, grain | Lensing only | None (simple disc) |

- Rendering pauses when the hero is off-screen or the tab is hidden. Data Saver, no WebGL2, or a lost graphics context shows a still image and the normal page.
- Reduced motion: still image by default. Entering remains possible, with no folding, shake or fly-throughs.

## Libraries: all free, no accounts, no API keys

| Library | Use | Licence |
|---|---|---|
| `three` **0.187.x** | 3D engine. Pinned because `postprocessing` does not yet accept 0.188 | MIT |
| `@react-three/fiber` 9 | three.js in React 19 | MIT |
| `@react-three/drei` 10 | Selected helpers only, e.g. `PerformanceMonitor` | MIT |
| `@react-three/postprocessing` 3 + `postprocessing` 6 | Bloom, grain, custom lensing | MIT / Zlib |
| `gsap` + `@gsap/react` | Camera sequences, `ScrollTrigger`, `SplitText` | Free "no charge" licence, covers portfolio sites |
| `zustand` 5 | Shared state between world and HUD | MIT |
| `vitest` (dev) | Tests for driving and layout logic | MIT |
| Already installed | Lenis, Motion, Tailwind 4, lucide | |

**Deliberately not used:** a physics engine (large download; hover driving needs only simple custom maths), WebGPU-only effects (WebGL2 covers more phones), downloaded models, CDN fonts, stock audio.

**Billing:** no new services. World images reuse Next's image optimiser with a few fixed sizes to stay light on Vercel's quota. The AI Twin is only called when a visitor sends a message, under its existing rate limits. I won't deploy or change any plan.

## Ready for your `.in` domain

Nothing in the 3D world depends on the domain: images, fonts and code all load from your own site. Four existing things do need attention:

| Found today | What happens |
|---|---|
| The site address defaults to `https://atharva.dev`, and search tags, sitemap and share previews use the address saved in your dashboard's SEO section | I'll make `NEXT_PUBLIC_SITE_URL` the one setting that controls all of them, with the dashboard value as backup |
| Clerk (dashboard sign-in) runs on every public page. With development keys, that can bounce first-time visitors through a Clerk address | I'll limit it to `/dashboard`, so the public site doesn't depend on Clerk at all |
| Dashboard sign-in on a real domain needs a Clerk production instance, its DNS records, and the matching address in Convex | You do this once; I'll write exact steps |
| Convex needs a production deployment with your content and server keys copied over | Same: exact steps |

I'll put these in `docs/DEPLOY.md`: domain, DNS, environment variables, Clerk, Convex, and a final checklist.

**Costs to know about:** the `.in` name itself is a yearly fee paid to a registrar, and the only unavoidable cost. Vercel's free plan accepts custom domains but is for non-commercial use. Because your site offers services, check its terms before launch. I won't buy a domain, change DNS or deploy without your say-so.

## Cookies and consent

**Rule: nothing is saved on a visitor's device until they press Accept.** That covers cookies and browser storage alike.

Today the public site saves a theme choice and an AI Twin visitor ID without asking, and Clerk can set cookies on every page.

- **Banner:** small, in the site's style, with equally prominent Accept and Reject. It never blocks the page, fits at 360px, works by keyboard, and stays clear of the world's controls.
- **Before a choice, or after Reject:** zero cookies and zero storage. Theme and Twin still work but reset on reload. Reject also deletes anything saved earlier.
- **After Accept:** theme and Twin chat are remembered.
- **Changing your mind:** a "Privacy choices" link in the footer, plus a short `/privacy` page listing exactly what is stored.
- **One consequence:** remembering a rejection would itself mean saving something, so the banner returns on the next visit.
- **One gatekeeper:** all public-page storage goes through `lib/consent.ts`, and a test fails if other public code touches storage directly. Any future analytics must use it too.
- **Dashboard exception:** `/dashboard` sign-in cannot work without Clerk's cookies. They load only there, never on public pages.

## Contact form (CORE-115)

- Name, email and message, on the normal page and at the black hole. The email link stays as a backup.
- Messages are saved in your existing Convex database and appear in a new owner-only dashboard section, with read and delete. No email service, so no bill, but also **no email notification**.
- Server-side validation, rate limits and a hidden spam trap. The privacy page says what is kept.

## Tracking in Velo

Parent: **CORE-56 Deploy Portfolio**. Once you approve, I'll extend its description and create these sub-issues in Core Operations, project Coding:

1. Barcode City: foundation
2. Barcode City: driveable city
3. Barcode City: content districts
4. Barcode City: spectacle and sound
5. Normal page motion
6. Cookie consent and privacy page
7. Performance, accessibility and mobile polish
8. `.in` domain readiness and deploy guide

The contact form uses the existing CORE-115. CORE-149 (Twin notes) stays untouched.

**As I work:** move an issue to In Progress when I start it; comment at milestones, on blockers and on changes to the plan; move it to Done only after its checks pass, with a comment saying what was tested. Phase 2 stays In Progress until you've tried the driving. CORE-56 stays open until the site is live. No keys or private data go into comments. If Velo is unreachable, I'll keep working, tell you, and catch it up afterwards.

## References studied

- [Bruno Simon](https://tympanus.net/codrops/2025/10/06/self-doubt-and-the-quest-for-fun-how-i-ended-up-turning-my-portfolio-into-a-game/): portfolio as a game
- [Brice Deguigne '26](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/): quality tiers, automatic step-down, shuffled particles so phones can draw fewer
- [Mathias Adolfsson '26](https://tympanus.net/codrops/2026/11/05/mathias-adolfsson-portfolio/): compile shaders before they're needed, image becomes the detail view
- [Reactive Depth](https://tympanus.net/codrops/2026/02/17/reactive-depth-building-a-scroll-driven-3d-image-tube-with-react-three-fiber/): one shared motion signal, no React re-renders per frame
- [Scroll distortion](https://tympanus.net/codrops/2024/07/18/how-to-create-distortion-and-grain-effects-on-scroll-with-shaders-in-three-js/) and [R3F performance guide](https://r3f.docs.pmnd.rs/advanced/scaling-performance)

## Phases

Work happens on a `feat/barcode-city` branch. Each phase ends with a working site and a desktop and mobile check.

**Phase 1: Foundation**
- Set up the Velo sub-issues first.
- Build the consent gatekeeper, banner and `/privacy` page, and limit Clerk to `/dashboard`, so everything later is built on them.
- **Get the contact form working first (CORE-115):** backend, dashboard inbox and normal-page form. It is useful with or without the game.
- Install the libraries; add a `test` script.
- Lazy-load the world with `next/dynamic` (`ssr: false`), so the normal page never waits for 3D code.
- Build tier detection, the state store, pause rules, the still-image fallback and an error boundary.
- Write the pure, tested generator: `PortfolioContent` in, city positions out. Must handle 0, 1 or 50 projects.

**Phase 2: Driveable city**
- Instanced towers, ground grid, fold shader, craft, trail, follow camera, collisions.
- Keyboard, touch and tour input. Enter, exit and Back.
- **I stop here for you to try it.** Driving feel is the biggest risk, so it gets settled before I build on it.

**Phase 3: Your content in the world**
- The seven-bar goal, its progress display, and the skill-to-project links.
- The working contact form at the black hole, with explored projects filled in.
- All five districts, project fly-through, detail sheet, HUD and mini-map.
- Every stop is also a real button for keyboard and screen-reader users.

**Phase 4: Spectacle**
- Logo-to-city intro, black hole lensing, smashable skill towers, pixel burst, and the finale inversion.
- Web Audio sound: speed-reactive drone, ticks, boost. Header toggle, off by default.

**Phase 5: The normal page**
- Kinetic headline, scrambling section titles, velocity-reactive signal band, project previews that distort on hover, magnetic buttons, theme change as a barcode wipe.
- Touch gets scroll-driven versions, since phones have no hover.

**Phase 6: Polish and launch prep**
- Performance tuning, accessibility pass, cross-browser check.
- Remaining domain changes and `docs/DEPLOY.md` from the section above.
- Content check: `public/` contains no `resume.pdf`, though seed data links to it, and seed metrics say "2+ projects". I'll check the live content and report anything wrong; edits stay yours.

## Files

**New**
- `components/world/`: `WorldGate.tsx` (lazy entry and fallback), `World.tsx` (canvas), `City`, `Craft`, `CameraRig`, `districts/*`, `effects/*`, `hud/*`
- `lib/world/`: `layout.ts`, `craft.ts`, `collision.ts`, `input.ts`, `quality.ts`, `store.ts`, `goal.ts`, `audio.ts`, with tests beside them

- `lib/consent.ts`, `components/portfolio/ConsentBanner.tsx`, `app/privacy/page.tsx`
- `convex/messages.ts`, `components/portfolio/ContactForm.tsx`, `app/dashboard/_components/sections/MessagesSection.tsx`
- `docs/DEPLOY.md`

**Changed**
- `app/page.tsx`: pass content to the world
- `components/portfolio/Hero.tsx`: city backdrop and Enter button. Stays server-rendered
- `components/portfolio/Header.tsx`: Enter and sound controls, including the mobile menu
- `components/datamatics/CommandPalette.tsx`: "Enter world" and "Fly to…" commands
- `components/motion/SmoothScroll.tsx`: sync Lenis with ScrollTrigger; pause while in the world
- Other `components/portfolio/*` sections and `app/globals.css`: Phase 5 motion
- `ThemeToggle.tsx`, `CommandPalette.tsx`, `TwinDrawer.tsx` and the theme script in `app/layout.tsx`: save only through the consent gatekeeper
- `convex/schema.ts`, `convex/lib/rateLimits.ts`, `app/dashboard/_components/EditorShell.tsx`, `Contact.tsx`: contact messages
- `lib/portfolio.ts`, `app/layout.tsx`, `app/robots.ts`, `app/sitemap.ts`, `proxy.ts`: domain readiness
- `.claude/plans/design-direction.md`: it bans parallax, glow and springs, so I'll add a written exception for the public site. Colour, type and square-corner rules stay

**Reused:** `BRAND_BARS` in `Marks.tsx` (needs exporting) for the craft, intro and goal; `openTwinDrawer()`; `ThemeToggle`'s theme source; types from `lib/content.ts`; the owner check in `convex/lib/owner.ts` for the message inbox.

**Untouched:** existing Convex content and functions, existing dashboard sections, and who is allowed to sign in.

## Technical rules

- Per-frame values live in refs, never React state. No allocations inside the frame loop.
- One canvas for both hero and full-screen modes; it is resized, never remounted.
- Billboard textures load through `/_next/image` (same origin, so Convex-hosted images avoid cross-origin problems), nearest first.
- Shaders compile during the intro to avoid a stutter later.
- Read `convex/_generated/ai/guidelines.md` before any Convex work.
- Read the bundled Next.js 16 docs and current R3F docs before writing against them.

## Verification

- **Automated:** `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` after each phase. Tests cover city layout, driving, collisions, input, tier choice, and the goal (any order, repeat visits, missing content).
- **In the browser:** full run at 360, 390, 768, 1024 and 1440px wide, portrait and landscape, both themes, reduced motion, and WebGL disabled. No console errors or horizontal scroll.
- **Consent:** in a fresh browser, inspect cookies, local, session and IndexedDB storage before a choice, after Reject, after Accept and after withdrawing, including while using the world and the Twin. The first two and the last must be completely empty.
- **Goal:** finish it by driving, by Tour alone, by keyboard alone and by touch. Aim for about two minutes by driving. Leaving partway never blocks anything.
- **Contact form:** send a test message end to end and see it in the dashboard. Also valid, invalid, spam-trap and rate-limited submissions. A signed-out visitor must not be able to read messages.
- **Domain:** production build run with a sample `.in` address; canonical tag, sitemap, robots and share image must all use it. Public page must load with no Clerk redirect, and `/dashboard` must still require sign-in.
- **iPhone Simulator:** Safari layout, safe areas, touch and Back.
- **Targets:** largest text visible within 2.5s on a throttled phone profile; no 3D code in the initial page load; world code at most 400KB compressed; 60fps on desktop, at least 45fps on a mid-range phone.
- **Your part:** a simulator can't prove real phone speed, so please open the Phase 2 and Phase 6 builds on your own phone over Wi-Fi. I'll show a frame-rate readout in development builds.
