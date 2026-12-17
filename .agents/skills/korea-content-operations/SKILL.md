---
name: korea-content-operations
description: Create or refresh researched English Korea travel guides, publish requested batches, and maintain this Korea Experience repository. Use only for this project, not generic travel advice.
---

# Korea Experience operations

Read `docs/roadmap/COMMERCIAL_REBUILD.md` and the current content registries before acting. Keep implementation/deployment/integration status accurate.

## Requested content

- Interpret “N new articles” as N new useful search intents; updates are separate. The approved launch40 may mix new and rewritten URLs.
- Inspect current primary sources, local search/community demand and existing URLs. Propose a short topic list and proceed within authorized scope. Default mix: evergreen50%, upcoming2–12weeks30%, currentseason20%; with sufficient evidence use proven60/season20/experiment20.
- Preserve existing URLs for equivalent intents. Give every article a stable ID, one primary category, journey/region/interests, evidence checks, media provenance and deliberate next actions.
- Prefer official sources for changing rules, prices, hours, reservations, entry, safety and healthcare. Link claims near the text. Label estimates/advice. Never fabricate experience, credentials, statistics, bookings, certainty or citations.
- Use real licensed photos for places; log author/license/original URL. Generated media is clearly illustrative. Built-in image generation first; Google image-only fallback is authorized within KRW10000/month, price/FX checked and reserved before calls. No paid call without a calculable remaining allowance.
- Use maps with verified coordinates, Korean addresses/copy and real navigation links; keep equivalent text accessible.
- Check content, internal relationships, evidence, licenses, metadata, mobile UI, build/export budget and actual deployment. Commit/push approved completed batches; verify Cloudflare commit and public routes. Update this project's status record.
- Never reuse a hero original across guides. Run the all-guide media guard, audit actual rendered anchors/IDs/media, and visually inspect every changed guide at 320/390/768/1440 plus open/error states. Use the isolated Playwright/axe workflow and inspect its screenshot artifacts; a successful build or a handful of screenshots is insufficient. Preserve source/client failures as explicit exceptions instead of turning off TLS/security or weakening assertions. Never publish unsupported expert identities/firsthand quotations from the legacy MDX component.
- When guide metadata, checked conditions or its photograph changes, run `npm run generate:cards -- --slug=<slug>` and inspect the card. Commit the reviewed preview. Cloudflare verifies its fingerprint.
- Use [affected checks](../../../docs/operations/MAINTENANCE.md#selecting-checks) once per candidate. Run `npm run verify:changed` and inspect the screenshots in `test-results/quality`. An isolated guide still needs all four widths, accessibility, interaction and editorial review. Keep checks of original sources, rights, claims and actionable advice on the changed guide. Do not repeat the build or unrelated guide checks after a successful run on identical inputs. For recovery or a genuinely sitewide change use the full mode.

## Maintenance

During the owner-approved 2026-12-17 through 2027-03-16 growth period (Korea time), use [the daily growth procedure](../../../docs/roadmap/GROWTH_90_DAYS.md). At the start of the existing daily task, inspect the private release ledger and run `npm run growth:daily`. Select at most one new English guide for the Korean day, including any manual releases. Check the editorial calendar, search demand and publication evidence. On Monday review up to five substantive updates for the week including any already released. For each verified release use the preflight, deployment and post-release sequence. No live social writes without confirmed brand channels, approved copy and photo rights and a locally authorized publisher. No unsolicited messages to prospective sponsors.

On the owner's Mac, use the verified [private Keychain launcher](../../../docs/operations/SOCIAL_PUBLISHING.md#verify-the-release-and-run) when present, running each daily check only once. For the first week, inspect `.private/editorial/week-one/` for previously researched drafts and verify primary sources again on each publication day. Existing Buffer reservations may feature other live guides. Keep those reservations intact. Use `npm run audit:archive` when reviewing older guides. Check the exact article, traffic, saves, links, date history and useful purpose before any removal.

At 10:00 KST read `.private/editorial/strategy.md` and check deployment, canonical URLs, sitemap, moderation, quotas and AdSense policy and delivery. Mondays at 16:00 KST report actual GA4 page views, search, referrals, engagement and ad revenue in Korean and update the private strategy for the next daily run. In the first week of each month review aged unindexed pages, ads experiments, regions, languages and storage. Escalate only decisions outside the owner's operating mandate.

Do not infer zero traffic from inaccessible reports. Use official read APIs when configured and authenticated browser reports as supplementary evidence. Missing/expired access means unverified. Never click live ads or manufacture traffic. Automation needs the local host/app running; do not label a missed run successful.

Retirement: publication90days plus actual unindexed status triggers a review, not deletion. Check technical causes, quality, demand, usage, backlinks, season and journey role. Improve valuable content once then revisit28days later; merge duplicates to equivalent301 targets; low-value unprotected standalone content gets404. Preserve recovery material and repair incoming body/hub/tool/language/community/saved-plan/search/sitemap links. Missing evidence means hold.

Keep private metrics, personal data and credentials outside Git. Never purchase/upgrade services. Honor hosting warning14000/block16000 export-file budgets without stripping framework route files.
