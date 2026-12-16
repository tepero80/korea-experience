---
title: "Korea Experience Postcards and City Photography - Plan"
type: feat
date: 2026-12-16
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Korea Experience Postcards and City Photography - Plan

## Goal Capsule

**Objective** — Travelers recognize the same publication on its three social profiles and across its website, choose a place from the map and reach a practical guide for the scene that caught their attention.

**Means** — Apply the selected B+C reference (KTD1) with the original postage stamp (KTD2) across the site and distribution channels (KTD4).

**Authority** — The owner's selection governs the visual direction and the scope of the existing queue. Repository release controls, photo provenance and private delivery records govern integration. Stop an affected action on a missing right, wrong identity, paid prompt, changed reservation or inconsistent release. Preserve recoverable evidence and continue independent checks.

**Execution** — One coordinated release on the existing feature branch. The lead integrates, verifies and ships through GitHub main and Cloudflare Pages. Verify account changes separately on each network. The community Worker has an independent authorization and deployment path.

---

## Product Contract

### Summary

The first screen invites a choice of six cities. A postcard leads into the selected city, where the reader can choose a photograph and open its story. Guide pages carry the same typography, paper, blue ink and photo treatment with the answer and practical details easy to find.

### Problem Frame

The design comparison ended at the city page. The current articles, navigation and social cards still use an older identity. Changing only the landing page would leave readers arriving from search or an existing social post with a different experience.

### Requirements

- R1. Use the original magpie, pine and red-blue Taegeuk stamp for the visible brand, icon and publisher image. Apply it to Instagram, Threads and Pinterest profiles with the complete silhouette readable in circular crops.
- R2. Reproduce B's pale blue map, decorated land and sea, six labeled markers, paper layers, handwritten city name, postmark and stamp. Begin with Busan. Selecting a city or using either arrow updates the location, guide list and destination link. Preserve a visible planning entry, destination directory, guide search, language selection and the existing featured route.
- R3. Apply C to the city hubs. Use wide photographic scenes, a large city title, a Korean name, a clear return path, route caption, photo choices and previous/next buttons. Keep arrival, planning, local guide and onward links. The six reference cities keep their recognizable scenes. Cover other destinations with their reviewed local material.
- R4. Carry the visual language across navigation, footers, directories, articles, tools, language editions and supporting pages. Preserve quick answers, reading order, real photo dimensions and attribution, Korean addresses, maps, saved items, share actions, accessibility, ad boundaries and archive disclosures.
- R5. Restyle future social images and the eighteen existing scheduled posts, six per network. Give each story a branded card, including the formerly text-only Threads entries. Preserve matching copy, links, board, precise schedule and automatic publication settings. Do not double-book any slot.
- R6. Preserve public URLs, localization and English fallbacks, structured data, search verification, consent rules and operability on narrow screens. Keep credentials, account identifiers and delivery receipts private. No purchases or new recurring services.

### Scope boundaries

Keep existing planning tools and guide content. This release changes their presentation. Profile biographies, login handles and account permissions stay as configured. Ad sales, billing, account enrollment and automatic future content generation remain outside this change.

### Sources

The machine-local comparison is a best-effort reference while the temporary directory exists at `/tmp/compound-engineering-501/ce-prototype/2026-12-16-korea-home`. See `decisions.md`, the selected home and B+C city states in `02-city/screens`, `home390.jpg`, `home1440.jpg`, `bc390.jpg` and `bc1440.jpg`. If the prototype is missing, proceed from these requirements. They govern any disagreement. Keep the comparison harness outside the repository. The owner selected the original illustration in `02-city/screens/img/magpie.png` for production.

The ongoing reading and discovery requirements are in [the home and guide brief](../intent/HOME_AND_GUIDE_DISCOVERY.md) and [the photography standard](../operations/EDITORIAL_PHOTOGRAPHY.md).

---

## Planning Contract

### Key Technical Decisions

- KTD1. Use B for the map and C for city photography (session-settled: user-directed — chosen over B-only city postcards for immersive city visits). Use interactive React components with ordinary links, a real initial server-rendered selection and history-safe navigation. Keep the full destination list below the changing selection. Avoid automatic slide changes.
- KTD2. Preserve the selected Taegeuk stamp (session-settled: user-directed — chosen over the solid red sun and the site's letter mark to carry the approved Korean motif). Derive web, icon, square and social variants from that same artwork. Keep local font notices and disclose the illustration and approximate [Natural Earth map](https://www.naturalearthdata.com/about/terms-of-use/) separately from photography.
- KTD3. Resolve city data, approved image records and guide URLs at build time. Send only the display fields to interactive components. Preserve the existing native discovery anchors, consent checks and retryable search index. Credit all scene photos. Use the registered Gyeongju museum exterior for the museum link. The comparison used a tomb photograph there. Display unaltered wayfinding photos and retain clearly labeled archive and no-photo states.
- KTD4. Update the entire queue (session-settled: user-directed — chosen over applying the new design only to future cards so all campaign posts match). Use [Buffer's edit input](https://developers.buffer.com/types/EditPostInput.html) to change only the selected media of future scheduled items. Omit scheduling fields. Use [uploaded image IDs](https://developers.buffer.com/guides/hosting-media.html) and respect the [Threads media and link constraint](https://developers.buffer.com/types/ThreadsPostMetadataInput.html). Keep photographer, license, adaptation and credit link on the image itself. Do not attach a second link preview to a Threads image. An unresolved media conflict holds that post for inspection. Retain the exact text and destination checked by the publisher.
- KTD5. Keep the one-time change limited to the backed-up channel, post and slot identities. Read each result after editing. Ambiguous requests require fresh evidence before any retry. Use the [official calendar editor](https://support.buffer.com/en-us/articles/how-to-use-buffers-calendar-feature-FSSKbH32DN) if the API cannot preserve an entry. No deletion or replacement on a failed edit.

### Data flow and evidence

Build-time guide and media registries supply the home selection and each city’s ordered scenes. A pointer or keyboard event changes the selection locally. Each destination and story uses a normal URL. The query and fragment are never copied into an analytics event. On return, restore only a validated city identifier. A missing identifier falls back to the opening city.

The social release uses a separate proof chain. Existing automatic reservation → verified source and original snapshot → one ready image → same-ID edit → fresh read with matching time, exact text, destination, image and channel. Check the same board on Pinterest. Reconcile local records without calling create. A confirmed change is durable even when another channel fails. Quarantine missing, ambiguous or drifted entries and never loop over unreviewed queue items.

### Assumptions

The reference fixes home and city art direction. For a guide, a cream postcard alongside a quick answer keeps the reader close to the route. Long headings, portrait signs and articles without approved covers need independent layouts. The localized editions use their own labels, available destinations and approved links. The existing social destinations and post text remain useful.

### Risks and recovery

Darken the part of a photo that sits behind light text. Check each crop and both warm and dark title treatments. A stale community service cannot block static pages. Treat an inaccessible management session as unverified. Restore web assets with a revert commit if necessary. Keep the previous queue snapshot and old files available for targeted recovery.

---

## Implementation Units

### U1. Stamp and shared design

**Goal and requirements** — Deliver R1, R4 and R6. No dependencies.

**Files** — `public/brand-mark.png`, `public/favicon.ico`, `public/icon.svg`, `public/fonts/`, `styles/design-system.css`, `app/globals.css`, `app/experience.css`, `components/Header.tsx`, `components/Footer.tsx`, `components/localized/LocalizedHeader.tsx`, `workers/community/src/index.tsx`, `workers/community/src/styles.ts`, `scripts/verify-export.ts`, `tests/e2e/discovery.spec.ts`.

**Approach** — Use KTD2 in all shells, with a single-line wordmark and accessible search, saved guides and language links. Synchronize the generated Worker stylesheet. Pair Manrope and Source Sans 3 with the reference's script for postcard notes and serif for city names. Preserve Korean typography.

**Tests and verification**

1. Inspect actual logo transparency, favicon sizes, square publisher metadata and avatar crops.
2. Open the mobile menu and language selector at 320px, use Escape, follow a saved link and return focus. Test the desktop search shortcut.

### U2. Postcard map

**Goal and requirements** — Deliver R2 and R6 after U1.

**Files** — `app/(english)/page.tsx`, `components/postcards/`, `lib/postcards.ts`, `lib/home-feature.ts`, `components/Search.tsx`, `tests/e2e/discovery.spec.ts`, `tests/e2e/analytics.spec.ts`.

**Approach** — Build an accessible map from the six reference coordinates with separate text targets. Reuse existing media and destination routes per KTD1 and KTD3. Keep the selected city's guides near its card and keep planning and guide search reachable.

**Tests and verification**

1. Select every city by keyboard and pointer. Check the photo, location, title, visit links and three guide destinations. Test both arrow boundaries and browser Back.
2. Open the original Gyeongju path, first-trip link, destination directory and credits. Check the first usable state without JavaScript and verify the original event boundaries.

### U3. City views and guide discovery

**Goal and requirements** — Deliver R3 and R6 after U1 and the data boundary in U2.

**Files** — `app/(english)/destinations/[region]/page.tsx`, `app/(english)/destinations/destinations.module.css`, `components/postcards/`, `lib/regions.ts`, `lib/destinations.ts`, `tests/e2e/discovery.spec.ts`.

**Approach** — Pair the six reference cities with the original scenes and other hubs with registered local views. Use explicit captions and credit links. Preserve a static cover when alternatives lack enough context. Keep the destination list and arrival/itinerary links in the initial export.

**Tests and verification**

1. Exercise each thumbnail, arrow and touch navigation. Confirm the scene and destination match the guide, with meaningful selection and focus states.
2. Check long names, one-photo cases, motion reduction, sparse hubs and return to the selected city.

### U4. Guides and supporting surfaces

**Goal and requirements** — Deliver R4 and R6 after U1.

**Files** — `app/(english)/blog/[slug]/page.tsx`, `app/(english)/blog/[slug]/article-editorial.module.css`, `app/editorial.css`, `app/experience.css`, `components/BlogCard.tsx`, `tests/e2e/traveler.spec.ts`, `tests/e2e/archive-integrity.spec.ts`.

**Approach** — Give the opening a distinctive paper, photo and ink composition, clear editorial hierarchy and readable prose. Adapt the archive, gallery and no-cover cases. Apply the shared typography, navigation and controls to search, listing, saved, tools and informational surfaces. Preserve article metadata and campaign verification selectors.

**Tests and verification**

1. Read guides with long headings, a portrait photo, a map, no image or a historical illustration. Exercise conditions, addresses, sharing, local saving, disclosure and unavailable community states.
2. Check calculator results, consent, sponsor labels, keyboard paths, print and mobile reading. Confirm editorial content stays ahead of ads.

### U5. Localized editions

**Goal and requirements** — Deliver R2–R4 and R6 for live language routes after U1–U3.

**Files** — `components/localized/LocalizedHome.tsx`, `components/localized/LocalizedDestinations.tsx`, `components/localized/LocalizedGuide.tsx`, `components/localized/Localized.module.css`, `app/[locale]/layout.localized.tsx`, `data/localization/`, `tests/e2e/localization.spec.ts`.

**Approach** — Pass localized labels, names and approved routes into the shared presentation. Keep translated answers, source panels and language fallback labels. Avoid adding unverified translations of guide bodies.

**Tests and verification**

1. Visit each language through the home switcher, choose a city, read a guide and return to English.
2. Inspect non-Latin labels, long names, card boundaries, translated search and existing calculator query propagation.

### U6. Social images and profile preparation

**Goal and requirements** — Deliver R1, R5 and R6 after U1.

**Files** — `scripts/social/card.ts`, `scripts/social/delivery.ts`, `scripts/social/buffer.ts`, `tests/social.test.ts`, `tests/social-delivery.test.ts`, `components/site/ShareActions.tsx`, `scripts/generate-cards.ts`, `lib/card-fingerprint.ts`, `data/card-credits.json`, `data/tool-card-credits.json`, `public/images/cards/`, `tests/e2e/traveler.spec.ts`, `docs/operations/SOCIAL_PUBLISHING.md`.

**Approach** — Before using the new renderer or any growth command, verify a private backup of all six original JPEGs, linked copy and receipts. Reuse the source illustration and a photo-led print layout. Compose the reviewed tips and image attribution at 1080 by 1350. Use the same uploaded photo per story across eligible channels. Keep queue identity, guide verification and retry protections unchanged. Apply the identity to the browser share canvas and static link previews. Fingerprint the new artwork and regenerate the home, guide, destination directory and tool cards at the original URLs.

**Tests and verification**

1. Render landscape and portrait photos with long titles, attribution and Korean text. Check image dimensions, important signs, exact links and credits.
2. Use fixture accounts to verify that a Threads post includes its image, existing slots remain reserved and no preview writes to the provider.
3. Inspect generated link previews and downloaded feed and story cards. Decode the result QR codes and confirm the destination and credit text survive.

### U7. Publication and account checks

**Goal and requirements** — Complete R1–R6 after U1–U6.

**Files** — `docs/intent/TRAVEL_EDITORIAL_DESIGN.md`, `docs/roadmap/COMMERCIAL_REBUILD.md`, `tests/e2e/discovery.spec.ts`, `tests/social-delivery.test.ts`. Keep release evidence and the finite queue edit outside public source.

**Approach** — Validate the production revision and domain. Upload the square profile artwork through each service. Apply KTD4–KTD5 after backing up the originals and verifying the active account mapping. Start with one scheduled item per network. Re-read its identity, media and metadata before continuing.

**Tests and verification**

1. Confirm the three real profile photos and all eighteen original IDs with one matching card each. Check the Pinterest board, destination, times and absence of duplicates.
2. Simulate a stale board, an ambiguous edit and an existing matching image. Only the last case can count as complete without a further mutation. Distinguish reservation proof, public delivery and traffic in the report.

---

## Verification Contract

Run `npm run sync:design`, `npm run check:community`, `npm run build`, the archive and guide audits and Playwright journeys at 320, 390, 768 and 1440 pixels. Record every affected route and width in a private coverage register. Inspect the rendered screenshots for the affected pages, including all guides and relevant open and error states. Retest defects and use selected journeys for deeper interactions. Verify export counts, browser focus, contrast, responsive images, working hrefs and mobile horizontal overflow. Keep framework files. Review the file budget at 14,000 and block ordinary growth at 16,000. Check the exact production receipt, public domain and fresh network readback. Block analytics and ads in synthetic journeys.

---

## Definition of Done

Each unit passes its stated checks. The site, articles, brand assets and scheduled posts match the selected direction. Existing routes, facts, rights, privacy choices and campaign attribution survive the change. Remove abandoned experiments and temporary comparison UI. Report any independent account or deployment gap separately, without counting future posts as published.
