# Korea Experience · 31 days to a million

December 28, 2026 through January 28, 2027 spans 31 intervals and 32 Korean calendar dates. Success means at least one valid day with 1,000,000 GA4 total users on koreaexperience.com. Retain the first confirmed crossing, observed peak, end date and final seven-day trend separately. Keep all evidence private. An unknown earlier day makes an observed crossing a lower bound on achievement and leaves the first date unresolved. Check again on February 1 after three full Korean dates have elapsed.

The owner authorized free, direct publishing to official profiles and public venues that allow the work, including new free brand accounts. No paid promotion, new spending, contracts, individual pitches, mass messages, fake activity or scraping. Respect account ownership, rights, consent and each venue’s posting rules. No TikTok business verification or document requests. Preserve existing posts, reservations and earlier campaign evidence.

## Daily publishing

The daily publishing window starts at 10:00 KST on the operating machine. Observe the [maintenance lock](../operations/MAINTENANCE.md) and coordinate with manual releases. Check that the previous production commit, GitHub main and the public domain agree. Use Node 24 with the project dependencies installed. On the owner's Mac, follow the [Keychain launcher instructions](../operations/SOCIAL_PUBLISHING.md#verify-the-release-and-run) to include the connected channels in each check.

1. Run `npm run growth:daily` after a clean export. The command checks due URLs, refreshes restricted reports, joins the sitemap to Google coverage and prepares approved cards. It reconciles Buffer when configured. Review `npm run growth:today` for the seven upcoming [editorial questions](../../data/growth-calendar.json). The ledger controls the day's allowance, including manually released stories. Run checks even if publication is held.

2. Prefer interactive challenges. Publish up to one distinct English guide when current demand, evidence and image rights support it. The substantive update cap is five per Monday–Sunday week. Do not publish filler.
3. Prepare drafts with `draft: true`. Verify dates and original sources again on the actual release day. For a new article set its publication date only as part of the approved release. Register a distinct licensed hero, author, original, evidence and actionable next steps. Generate the changed cards using `npm run generate:cards -- --slug=<slug>`, inspect the output and run [the affected checks](../operations/MAINTENANCE.md#selecting-checks) once with `npm run verify:changed`. A public guide run includes a single production build, the global integrity checks, selected entry pages and browser checks for the changed guides. Use the selection report to decide whether the separate Worker needs verification. Regenerate a single tool card with `--tool=<tool-slug>`. Check the inventory, hero guard, canonical, translated approvals, sitemap, real addresses, navigation, empty/error states, links and images. Run isolated Playwright and axe at 320, 390, 768 and 1440 pixels and examine screenshots. Hold if checks fail. Keep the RSC files and review the actual file count at 14,000. Block ordinary file-increasing deployments at 16,000.
4. Commit the verified change, including generated catalogs and cards. Run `npm run growth:preflight` against the last observed production release. Push the approved change to main and verify the exact Cloudflare Pages check for that commit. Then run `npm run growth:after-release`. It requires GitHub CLI access, the clean matching checkout, a built export and the private release baseline. It matches the deployed revision and unique build host against the live domain using [Cloudflare Pages build variables](https://developers.cloudflare.com/pages/configuration/build-configuration/). Preview builds cannot provide a production receipt. It checks production health, live titles, article text and canonical URLs, records dated URL inspections, and notifies [IndexNow](https://www.indexnow.org/documentation) for verified changes using the site’s public ownership file. HTTP 200 indicates receipt and 202 indicates pending key validation. Check real indexing separately. Resolve failures before retrying on the same commit. Preserve the original receipt under `.private/reports/releases/`.

5. Preserve existing guide campaigns in [the approved queue](../../data/social-queue.json). Follow [Buffer setup](../operations/SOCIAL_PUBLISHING.md) for those campaigns. Separate challenge media and delivery evidence from the guide queue. Include previously reserved posts in the daily cap of two each for TikTok, Instagram and YouTube, three each for Threads and Pinterest. Verify actual live destinations and media before delivery. Never retry an ambiguous submission until reconciled.

## Challenge distribution

The shared /play collection offers 30 starting challenges in each of ten categories. Select a public id using the id parameter. A trio produces a card with a friend link. A comparison fragment contains only the challenge code and aggregate play style. Keep answers, notes and private identifiers out of requests. No server account is needed. Provide native translations only where verified, otherwise keep the original English text.

- Run `npm run sprint:queue` for the current date and `npm run sprint:queue -- --plan` at 22:00 for the next date. Prepare ten distinct hypotheses daily. The files in the dated private sprint directory are proposals. Compare them with official channel schedules, the delivery ledger and current rights. Replace a full or unavailable slot with a verified alternative or mark it held.
- Render with `npm run sprint:media -- --id=stage-01 --source=threads --dir=.private/reports/YYYY-MM-DD/creative`. For video, supply a trusted local executable with `--ffmpeg` and an original licensed WAV with `--audio`. Inspect final images and listen to videos. Check mobile overlays and the exact QR destination. Avoid repeated hooks, stock music, fake standings and identical mass submissions.
- Distinguish prepared, remotely scheduled, published, exposed and engaged. Count a creative or translation of an existing challenge once. Treat unknown attribution as unresolved. Hold rules and target windows are recorded in the private strategy.

## Hourly checks

At minute 20 run `npm run sprint:pulse`. The last complete hour uses the production zone for Cloudflare, with browser and server observations separated. GA4 hourly reports are provisional. The check updates a private local HTML dashboard, keeps only aggregate metrics and reuses a completed slot. It does not deploy, publish, inspect the full search archive or refresh advertising reports. Fix confirmed issues under the maintenance lock. Group public releases by impact. After a failed operation reconcile the evidence before retrying.

## Monday decisions

At 16:00 KST, review comparable mature cohorts, verified traffic sources, referrals, publication failures and current constraints. Archive the previous strategy and a dated Korean report. Report only evidence, decisions, limitations and important user choices. End publishing on January 28 and report the settled result on February 1.

| KST | Planning line for daily visitors |
|---|---:|
| Dec 28 | 8 |
| Jan 4 | 110 |
| Jan 11 | 1,571 |
| Jan 18 | 22,425 |
| Jan 25 | 320,053 |
| Jan 28 | 1,000,000 |

Reallocate after two consecutive measured misses. Never count an empty row as a miss. Review early signals after an hour and mature signals at 24 hours, 72 hours and seven days. A planning line is not a forecast.

Read `.private/reports/search-coverage-latest.json` after `npm run growth:coverage`. The local input `.private/reports/search-coverage.json` uses `property: sc-domain:koreaexperience.com`, `scope: submitted`, a common `asOf` date and three `groups` called `indexed`, `discovered` and `crawled`. Each holds a numeric `total` and an `examples` object mapping canonical URLs to their last crawl date. Use the submitted pages report and its dated detail exports. Confirm the selected UI filter, compare each total with the chart and check all included URLs against that snapshot of the sitemap. The example limit leaves some URLs unknown. Never use a missing example to classify an individual article, infer its publication date or remove it.

## Advertising

Revenue work is on hold as of December 27. Maintain privacy and policy safeguards. The procedures below are for a future authorized trial only.

Use the [media kit and sponsorship rules](../operations/PARTNERSHIPS.md) and keep all negotiation, contact and payment records outside Git. The first two weeks measure delivery on the existing unit. Before any experiment confirm comparable URL reporting, campaign dates, consent, publisher policy and baseline reading and completion rates. Keep sensitive topics and essential task steps out of each group.

In `data/ad-schedule.json`, a single trial specifies `mode` of `move` or `second`, inclusive Korean dates `start` and `end`, `control` guide slugs and a `treatment` object mapping slugs to approved later heading IDs. A move replaces the original slot. A second requires its own authorized `secondSlot`. Never place ads within a key answer, price comparison, map, safety instruction or interactive tool. Review each rendered location before activation. The inactive schedule keeps the standard single unit. Evaluate at least 14 days and 1,000 AdSense page views in each arm.

Record actual `days`, `control` and `variant` in `.private/reports/placement-trial.json` using `pageViews`, `estimatedUsd`, `readingRate` and `completionRate` per arm. Use comparable reader cohorts, common definitions and fractions from 0 to 1. Include `policyIssue` and `layoutRegression` if observed. Run `npm run growth:today`. Stop the test and return to the control on policy or layout issues, or a relative loss of at least 10% in either task rate. A proposed winner needs review before rollout. Recheck file limits, site health, actual Worker 1102/CPU failures and free quotas before promotion.
