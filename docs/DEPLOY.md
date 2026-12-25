# Putting the site live

Nothing here has been done yet. The site has only run on a development backend and as a production
build on one computer. Work through the steps in order. Never paste a key into a chat, an issue or
a commit.

## 1. Decide first

**The host.** Chosen on 25 December 2026: Vercel's free Hobby plan. The terms below still apply to it.

Vercel's [terms](https://vercel.com/legal/terms) limit its free Hobby plan to
personal or non-commercial use, and this site offers paid services. Read the
[fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines) before choosing.

| Choice | What it means |
| --- | --- |
| Vercel Pro | Commercial use is allowed. It has a monthly fee and needs a payment method, so extra usage can cost money |
| Vercel Hobby | Free, but selling services on it may break the terms |
| Another host | The site is a normal Next.js app. The AI Twin also needs somewhere to keep its chats running; see `node_modules/eve/docs/guides/deployment/self-hosting` |

**The Twin on a paid plan.** The rule for this project is that the Twin must never cost money. On
Vercel Pro, check that the plan's included usage covers it: up to 1,000 messages a month at about
25 workflow events each, plus function time. Set a spend limit in Vercel. If you can't be sure,
launch with the Twin switched off (Dashboard → AI Twin). The site works without it.

**Visit counts.** The site has Vercel Web Analytics built in. It only runs on Vercel, and only for
visitors who press Accept, so it counts fewer people than really visit. Nothing is counted until you
turn on Analytics in the Vercel project. [Limits and prices](https://vercel.com/docs/analytics/limits-and-pricing):

- Hobby includes 50,000 events a month and never charges for more; it pauses instead.
- Pro includes none, so every event is billed. Leave it off there, or set a spend limit first.

On another host, choose a different tool and update `SiteAnalytics.tsx` and `/privacy`.

**Payment methods.** Check that none of these accounts has one, right before launch:

- [ ] OpenRouter
- [ ] NVIDIA (it has no price limit per request; if you add a card, remove `NVIDIA_API_KEY` everywhere first)
- [ ] Convex
- [ ] Resend

## 2. Domain

1. Buy the `.in` domain from any registrar.
2. Add it to the host's project, both with and without `www`, and let one redirect to the other.
3. Copy the DNS records the host shows you into the registrar. Don't copy values from a guide; they change.
4. Wait until the host shows a valid certificate.

Clerk and Resend each need their own records on the same domain (steps 4 and 6).

## 3. Convex

1. Back up what you have: `npx convex export --include-file-storage --path backup.zip`
2. Create the production deployment in the Convex dashboard, and a production deploy key.
3. Set the variables in the table below on that deployment: `npx convex env set NAME --prod`.
4. Push the code: `npx convex deploy`
5. Copy the content. **This replaces everything on production**, so only do it on the empty, new
   deployment: `npx convex import --prod --replace-all backup.zip`
6. Files uploaded in the dashboard (a résumé PDF or pictures) keep an address on the old
   deployment. Upload them again on the live dashboard. Pictures in `/projects/` need nothing.
7. After the site is up, press the resync button in Dashboard → AI Twin, so the Twin can search.

## 4. Clerk

1. Create a production instance and add its DNS records.
2. Repeat the two dashboard steps from the README: turn on the Convex integration, and add the email
   claim to the session token.
3. Allow only your own sign-in, or close sign-ups. `OWNER_EMAILS` protects the data either way.
4. If you sign in with Google or GitHub, production needs your own credentials for it.

## 5. Settings

Names only. "Site" is the host's environment variables; "Convex" is the production deployment.

| Name | Site | Convex | What it's for |
| --- | :-: | :-: | --- |
| `NEXT_PUBLIC_SITE_URL` | ✓ | ✓ | The full address, such as `https://example.in`. Search tags, sitemap, share pictures, links in alerts |
| `NEXT_PUBLIC_CONVEX_URL` | ✓ | | Production deployment, ending `.convex.cloud` |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | ✓ | | The same one, ending `.convex.site` |
| `CONVEX_DEPLOY_KEY` | ✓ | | Only if the host also deploys Convex (step 7) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | ✓ | | Production key |
| `CLERK_SECRET_KEY` | ✓ | | Production key |
| `CLERK_FRONTEND_API_URL` | | ✓ | Production address |
| `OWNER_EMAILS` | ✓ | ✓ | Who may use the dashboard. Must match |
| `TWIN_SECRET` | ✓ | ✓ | Must match. Make a new one: `openssl rand -hex 32` |
| `NVIDIA_API_KEY` | ✓ | ✓ | Free models |
| `OPENROUTER_API_KEY` | ✓ | ✓ | Free models |
| `RESEND_API_KEY`, `ALERT_EMAIL_TO`, `ALERT_EMAIL_FROM` | | ✓ | Email alerts |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | | ✓ | Telegram alerts |
| `DISCORD_WEBHOOK_URL` | | ✓ | Discord alerts |

`NEXT_PUBLIC_` values are built into the pages, so changing one needs a new build. Don't set
`AI_GATEWAY_API_KEY`: the Twin must not reach paid models.

If you type a secret with a pipe, `convex env set` can store an empty value. Use `--from-file`, or
check afterwards with `npx convex env list --prod` on your own screen.

## 6. Alerts

Every enquiry is saved to the dashboard inbox, whatever happens to its alerts. A channel without its
settings is skipped. Until a domain is verified in Resend, email only reaches the address you signed
up with. After verifying it, set `ALERT_EMAIL_FROM`. Each channel sends at most 10 alerts an hour.

## 7. Release

Check the exact code first:

```bash
pnpm install --frozen-lockfile
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm start -p 3100                         # in a second terminal
E2E_URL=http://localhost:3100 pnpm test:e2e
```

Then merge to `main` and let the host build it with `pnpm build`. To release Convex and the site
together, use `npx convex deploy --cmd "pnpm build"` as the build command, for production only.

Visitor limits count each network by the `x-forwarded-for` header. Vercel sets it itself. On another
host, make sure its proxy replaces the header and doesn't pass on what the visitor sent.

## 8. Limits already in place

| What | Limit |
| --- | --- |
| Twin, one visitor | 20 messages an hour |
| Twin, one network | 40 an hour |
| Twin, everyone | 60 an hour and 1,000 a month |
| Contact form | 3 an hour per address, 40 an hour in total |
| Alerts | 10 an hour per channel |

At a limit the Twin says it's resting and shows the contact form. The numbers are in
`convex/lib/rateLimits.ts` and `convex/twinLimits.ts`.

## 9. Check the live site

- [ ] The homepage, every project, `/resume`, `/privacy` and `/terms` open on a real phone and a computer
- [ ] An unknown project address shows "not found"
- [ ] `/sitemap.xml` and `/robots.txt` show the new domain
- [ ] A link shared in a chat app shows a picture and the right title
- [ ] In a private window, no cookies or saved data appear before pressing Accept
- [ ] Take a drive, visit a stop, press the phone's Back button
- [ ] Send yourself an enquiry. The thank-you page opens, and it reaches the inbox and each alert channel, and the dashboard link in it works
- [ ] Ask the Twin about a project, then something unrelated. It answers the first and declines the second
- [ ] If you turned Analytics on: press Accept, open two pages, and see them counted in Vercel
- [ ] Switch the Twin off and on in the dashboard
- [ ] Sign in to `/dashboard` with your address, and confirm another address is refused
- [ ] Look again for payment methods (step 1)
- [ ] The next day, check usage in Vercel, Convex, OpenRouter and NVIDIA

## 10. Undo a release

1. **The site:** in Vercel, open Deployments and roll back, or run `vercel rollback`. The free plan
   only goes back one release.
2. **Convex** has no such button. Check out the last good commit and run `npx convex deploy`. New
   fields are optional, so older code can read newer data.
3. **The content:** `npx convex export --prod --include-file-storage --path before-restore.zip`, then
   import an earlier backup. That replaces everything, including enquiries received since.
4. **Only the Twin misbehaves:** switch it off in Dashboard → AI Twin. It stops straight away.
5. **A key leaked:** make a new one with the provider, set it in both places, build again, then
   delete the old one. Changing `TWIN_SECRET` ends open chats and does no other harm.

Make a backup before every release that changes `convex/`.
