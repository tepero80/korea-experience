---
title: "Apply the publication measurement and ad rules across editions - Plan"
type: feat
date: 2026-12-17
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Apply the publication measurement and ad rules across editions

## Goal Capsule

The owner wants reliable page-view measurement and a single ad on every eligible content page in all eight editions. The common English measurement choices, protected placements and consent controls apply. Withhold a slot on screens without useful publisher content or where it could interfere with user tasks. Do not infer actual impressions or unique people from script presence.

## Product Contract

### Requirements

- R1. Treat a translated public page like the English page. Retain its language path, strip private fields, avoid duplicate views and keep consent controls available in the selected language. Deny analytics storage by default. Essential-only or blocked storage stops GA. Never send an account, callback or private sharing path.
- R2. Give every currently approved translated guide one standard responsive placement after planning recommendations. Preserve existing English placements. Review home, destinations, tools and editorial hubs across languages for useful content and provide one clearly labeled ad after the content. Use the configured publisher unit with the existing region-specific consent message. No account settings, billing or automatic ads changes.
- R3. Keep advertising off incomplete translations, previews, accounts, saved lists, errors, private workflows and navigation-only pages. Keep ads out of interactive controls and protect shared tools from passing private input or account state. Do not multiply script loads or ad requests on rerenders.
- R4. Compare adjacent windows using GA4, Search Console and AdSense API totals, separate telemetry gaps from reader behavior and give the Mac editor an updated strategy. Retain source data privately. Check actual favicon delivery and leave both Search Console properties intact.

## Planning Contract

- KTD1. Share existing consent state and localized copy through the publication frame. Mount a single production measurement component at each language root. Match only known locale prefixes followed by recognized public paths. Protect the original referrer and campaign allowlists. Do not introduce identity or storage before opt-in.
- KTD2. Use positive content eligibility. On translated article routes require a current approved guide. On other public surfaces require substantive editorial content. The owner's expansion includes explanatory tools and supersedes the blanket exclusion of tool pages. Exclude private results, shared inputs, drafts and preview builds. Leave English trial and sponsored logic independent. Load the existing AdSense script once when an eligible slot needs it or the privacy page requires its consent controls. Check URL eligibility before requesting ads, including after client navigation. Keep the production host and CMP checks. Maintain space away from controls and hide unfilled units.
- KTD3. Use the Google publisher content and interference rules in [Publisher Policies](https://support.google.com/publisherpolicies/answer/10502938). A rendered placeholder alone cannot establish delivery. Keep local tests isolated and never click ads. Restore previous components or remove the new placements if the publication or consent gates fail.
- KTD4. Use the last common complete search date for the side-by-side analysis. Show aggregate AdSense earnings before rounding. Do not impute missing traffic or share private operational numbers in the repository.

## Implementation Units

### U1. Restore public measurement coverage

Covers R1. Update the public path guard, locale root, shared banner and footer. Exercise all editions, accepted, declined and unset choices, query and fragment removal, preview and private paths. Reuse the existing analytics tests and production-host simulation. Separate work on localized engagement and discovery from the page-view guard. Target the real reading body, recognize translated source paths in reporting, and preserve consent gating. Localize the advertising privacy controls on the English policy page.

### U2. Apply the advertising inventory rules

Covers R2 and R3 using U1's shared frame and public boundaries. Share the ad component and localized labels. Add one slot after approved editorial material. Check eligibility, duplicate mounts, exclusions, UI spacing and script loading with isolated network fixtures. Update the operating rules.

### U3. Integrate, publish and hand off

Covers R4 and verifies U1–U2. Audit the official date windows, publish only validated site changes, inspect actual served code on deployed routes and record strategy changes and checks privately. Keep scheduled posts unchanged.

## Verification Contract

Use the existing unit suite, one production export, targeted mobile and desktop Playwright checks and representative localized screenshots. Include translated engagement, navigation, privacy settings, blocked scripts, unfilled units, tool URLs containing private inputs, and the placement order. Validate production branch identity, sitemap, export budget, public response bytes and approved language routing. Isolate browser tests from live ads and analytics. Keep live Google data, placement eligibility and observed public delivery distinct.

## Definition of Done

Every edition offers the same choice and emits only permitted page views. Eligible content has a single safe placement. Excluded screens have none. The operating record captures comparability limits, dates, evidence and concrete decisions.
