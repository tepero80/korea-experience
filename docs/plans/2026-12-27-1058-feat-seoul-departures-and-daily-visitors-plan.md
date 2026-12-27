---
title: "Shareable Seoul departures and daily visitors - Plan"
type: feat
date: 2026-12-27
---

# Shareable Seoul departures and daily visitors - Plan

## Goal Capsule

Travelers can decide when to leave and share a useful result with their group. The operator can identify which experiments bring readers and measure daily visitors without counting views as people. Revenue work is deferred.

The owner's operating mandate, this project's operating instructions and the existing editorial, privacy and publishing rules govern one site release. The lead owns verification and release. Stop a distribution step when ownership, rights, schedule conflicts or a remote response are unclear. Preserve prior reservations and private records. No spending, affiliate signup, individual sales contacts, terms or contracts.

---

## Product Contract

### Summary and problem frame

Travelers often have a confirmed time and a much less clear departure plan. An [evening departure question](https://www.reddit.com/r/koreatravel/comments/1dsn4p7/how_to_spend_time_at_airport_for_late_flight/) and [Seoul's year-end transport notice](https://www.seoul.go.kr/story/bell/mobile.html) illustrate two different deadlines. These examples establish use cases. Measure distribution by actual arrivals and daily visitors. The owner's December 27 priority is one million daily visitors. A page view, profile impression and session can each be recorded multiple times for one person.

### Requirements

- R1. Offer a static English page with a working local calculator for an Incheon flight or a verified last ride. Include a Korean calendar day, explicit time allowances, terminal where relevant and day rollover. Anchor the last ride at the user's own boarding point on a service that reaches the destination including all transfers. Distinguish user assumptions from schedules. Give a recovery path for missed deadlines, changes and invalid values.
- R2. Make a mobile result easy to copy or keep offline. A traveler controls whether to share any times. No booking numbers, contact details, personal URLs, raw inputs or results reach analytics, storage or tracking links.
- R3. Reach the tool from the home page, tools directory, appropriate live guide contexts and the Instagram directory. Keep the original timed guide links and supported language navigation. Provide a canonical URL, preview and discoverable static links. A new utility does not consume a guide publication.
- R4. Measure one million daily visitors using GA4 totalUsers by Korea date and the exact public hostname. Report the latest day separately from the seven-day mean. Keep the March 16 daily outcome and the March 10–16 sustained result distinct. No revenue gate, ad changes or monetization work.
- R5. Measure genuine arrivals, useful actions, share actions and expected landing sessions separately. Keep setup at existing consent levels or stricter. Preserve missing observations. Never interpret an image download as a new visitor or a scheduled post as delivery.
- R6. Run an organic distribution experiment using verified owned surfaces and distinct editorial value. Protect the existing campaign queue. Prepare the daily and weekly operating instructions for later application to those same tasks. Do not create, replace or change the scheduler records. Keep all raw measurements private.

---

## Planning Contract

### Key technical decisions

- KTD1. Follow the explicit route in `app/(english)/tools/trip-finder`. Register a standalone preview in `lib/tool-preview.ts`, static sitemap entry and an explicit release check. Keep `PRACTICAL_TOOLS` unchanged because it also controls localized implementations and advertising. Reuse edition fallback for the English calculator. Use public clock arithmetic with an explicit Seoul date and bounded whole minutes. No provider timetable or live train guarantee. The mode may be selected by a fixed fragment that carries no trip values.
- KTD2. The general sharing component builds third-party URLs. Use a dedicated local text copy and canvas download with a constant public link instead. Keep example times labeled. When an input changes clear the old result and sharing status. Include the date on each time and state the time zone. Keep group instructions readable without downloading.
- KTD3. Keep the recurring English-guide queue in `scripts/social` and its `ke90` history intact. Restrict the separate tool campaign to explicit public source and content pairs on its own path. Use existing coarse events and optional consent in `lib/analytics.ts`. Preserve existing exclusions and opt-outs. Count a public result and a provider report separately.
- KTD4. Use the [GA4 total-user definition](https://support.google.com/analytics/answer/12253918). Reuse the site reporting client, settled-day gate and strict schema checks. Keep page views as diagnostics. Rebuild a trend only from true daily total-user rows. No revenue, active-user, browser-visit, server-request or PV substitution. Retain older reports with their original meaning.
- KTD5. Keep the existing tasks intact. Prepare human-readable replacements for the next request, verify their shared inputs and leave the scheduler alone. Compare owned channel reports with dated traffic signals. Record unresolved attribution, especially when observed sessions coincide with publication and native link traffic is absent.

### System-wide impact, dependencies and limits

The route is additive. Existing English and translated pages, saved guides, current ad positions, account workers and campaign identifiers must keep working. Keep static fallback instructions available. Dated facts require official checks and a cutoff or an explicit historical date. Existing site metrics use different denominators. Orders of magnitude, closed-day comparisons and confirmed delivery matter more than small rates. Revert site changes through a normal release if they expose inputs or block readers. A social write with an uncertain result requires read-only reconciliation before any retry.

---

## Implementation Units

### U1. Departure calculation and group handoff

R1, R2. Build on the site's paper and stamp styling. Cover two worked examples, month/year boundaries, invalid totals, adverse buffers, stale results and explicit copy/download. Check browser-independent KST math and the visible card.

### U2. Entry points, discovery and measurement

R3, R5. Connect U1 from relevant pages, support fallback and generate the social preview. Register the exact tool route for release checks. Test consent behavior, synthetic traffic isolation, private URL stripping, strict attribution and static HTML. Verify no change to existing reservations or guide tracking.

### U3. Daily visitor reporting

R4, R5. Adapt the private growth dashboard and reporting tests. Validate KST, exact metric headers, actual zero, partial coverage, duplicates, thresholded or sampled reports, previous windows and missing data. Keep the legacy reporting detail available for diagnostics. Use reused data when current and supplement only missing rows.

### U4. Editorial and distribution execution

R5, R6. Keep the working strategy, before/after evidence and test decisions in the private operating files. Check the new public URL and deploy proof before promotion. Distinguish on-site promotion, actual channel publication, acceptance and verified traffic. Match the approved source, medium, campaign, key and landing path on the same session-scoped row. Separate a directory referral from external acquisition. An unrelated landing and a tagged session on a different page must not add up to a success. Keep restricted or missing data unknown. Compare against matched windows and enable explicit hold and stop decisions.

---

## Verification Contract

Test the calculation and tracking policies first. Generate only the new tool card, inspect the actual image, and run `npm run verify:changed` against the last verified production revision. Shared surfaces warrant the selected full mode. Inspect mobile and desktop views across four widths including validation, saved image, deadline rollover, keyboard and accessibility. Keep analytics and ads mocked in browser tests. Verify the budget, preflight, GitHub main, Cloudflare production proof, canonical and sitemap, post-release checks and the original reservation ledger. Use real published content only for public promotion. Do not manufacture clicks or conversions.

## Definition of Done

A reader can calculate, check and take away a plan on production. An operator can examine daily users and attribution without using private inputs. The daily and weekly settings prepared for the owner have a baseline, specific alternatives and stop decisions. No scheduler changes take effect in this task. Report any remaining delivery or measurement gaps separately from the verified changes.
