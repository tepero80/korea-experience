---
title: "Find new guides and defer offscreen ad requests - Plan"
type: fix
date: 2026-12-24
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Find new guides and defer offscreen ad requests

## Goal Capsule

The owner asked for immediate indexing, ad delivery and social referral improvements. Improve public discovery and suppress requests for slots far below the reader. Keep existing links, privacy controls, advertising policy, publication limits and booked campaigns intact.

## Product Contract

### Requirements

- R1. Provide crawlable links on the English homepage to the newest published, reviewed and indexable English guides. Keep the original curated introduction. Never change dates for discovery.
- R2. On eligible pages retain one responsive slot at its present location. Defer the ad request until the slot approaches the visible viewport and the document is visible. Leave the consent script available, preserve existing exclusions and prevent duplicates, including during navigation. No synthetic ad clicks.
- R3. Help Instagram readers match a post to its guide by title, posting date and the reviewed travel tip. Preserve campaign URLs and credit links. Never promote an upcoming Instagram edition before its slot. Do not change booked posts.
- R4. React to signals daily, preserve dated evidence privately, and verify indexing and delivery separately from any request, without promising external outcomes.

## Planning Contract

- KTD1. Existing archive and feed links are insufficient to expose new guides directly on the home page. Use the existing published inventory, sort by publication date and show the newest seven in the static home HTML after the curated section. Use visible, responsive anchors and no extra dependency.
- KTD2. The page currently queues every eligible placement on mount, including deep slots on visits without a scroll. Keep the loader and consent callback independent of the request. Use the native IntersectionObserver with a bounded margin, a visible-document check, cleanup, a safe fallback and one request per live placement. Do not change ad code, ad slots, geographic access or targeting. Compare matched ads and actual impressions after release, since changes in traffic mix also affect delivery.
- KTD3. The Instagram link list opens the day's entry at midnight despite evening scheduling. Respect 20:00 KST and inclusive expiry, update an already open page and resume after backgrounding. Do not describe eligibility as confirmed publication. Preserve manual and provider checks.

## Implementation Units

### U1. Home discovery and Instagram handoff

Covers R1 and R3 in the English homepage and Instagram directory. Test reachability of new article links without JavaScript, ordering, campaign windows, accessible names and tracked landing URLs.

### U2. Ad request lifecycle

Covers R2 in the existing AdSlot component and isolated analytics tests. Exercise near and far slots, hash and query changes, disabled ads, private paths, blocked scripts and repeated scrolls. Cross-check responsive layouts and preserve CMP behavior.

### U3. Operational follow-through

Covers R4 after U1 and U2. Verify the combined change, latest deployed baseline and real site, retain independent operational evidence and update everyday procedures. Keep provider responses, estimated metrics and private prompts out of Git.

## Verification Contract

Use the repository checks once against a verified base. Review changed screens on mobile and desktop, verify home anchors in the static export, inspect the actual production revision, and simulate ad requests only with a network-isolated fixture. Use the official Search Console, analytics and delivery reports separately. Stop or roll back on privacy regressions, duplicate submissions or degraded reader access.

## Definition of Done

The site exposes eligible recent guides, the Instagram directory matches the card and schedule, ad requests wait until the document is visible and the slot is within the bounded viewport margin, and the local operator has an explicit response plan without waiting for Monday. Measure provider outcomes over comparable windows.
