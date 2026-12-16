---
title: "Korea Experience navigation in eight languages"
type: feat
date: 2026-12-16
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Korea Experience navigation in eight languages

## Goal Capsule

**Objective** — A visitor can plan, browse, search, save and return to a guide from any edition, including when the story is available only in English.

**Means** — Share the menu, switch languages within the same resource and keep the owner's existing approval rules for translated content.

**Authority** — The owner’s latest decision keeps My Account available and hides Community. Follow the repository’s release, privacy and translation gates. Hold an unsafe or unverified write. Preserve data, consent, URLs and provider permissions.

**Execution** — One release on the current feature branch. The lead verifies the export and pushes the approved change to GitHub main, checks Cloudflare Pages and the public domain, then records evidence privately. The separate Worker has an independent deployment path.

---

## Product Contract

### Problem

English readers currently get a four-topic navigation plus Community. Other editions have three links, two pointing to sections on the homepage. The English language selector moves between the header, the photo and the article, and is missing on some pages. Switching from an untranslated article can send a reader back to the home page. A translated guide has no save button.

### Requirements

- R1. Keep the same menu order and reachable actions on desktop and mobile across English, Korean, Japanese, Simplified Chinese, Traditional Chinese, Vietnamese, Indonesian and Thai. Provide trip planning, destinations, guides, tools, search, saved guides, My Account and one language selector in the header.
- R2. A language change keeps the same story, city, directory or tool. Use approved translations where available. Otherwise keep the current English content, identify its language and retain the chosen interface for onward navigation. Switching back to English restores its conventional URL.
- R3. Translate common navigation, headings, collection descriptions, filters, status messages and controls at menu destinations. Readers must still find the full published guide library, destination inventory and tools. Keep the existing search, planning results, checked advice and English archives.
- R4. Allow a guide to be saved and removed in every edition. Use the same stable guide ID across languages. Preserve local saves, past unavailable items, undo, account sync and consent. Explain guest storage and the English account handoff clearly.
- R5. Hide the Community menu and unsolicited discussion prompts. Keep old deep links, account features and moderation available. Never erase community, profile, itinerary or saved-guide data.
- R6. Retain B+C and the original stamped artwork, accessibility, canonical URLs, published alternates, quality gates and daily release limits. No unapproved article translations, new external writes, paid services or additional analytics collection.

### Boundaries

The change covers the publication and its common reader controls. The separate English sign-in and account-management service and historical direct community addresses stay available. Authentication settings, user data, moderation, social reservations and the editorial review status of older content stay unchanged.

---

## Planning Contract

### Key technical decisions

- KTD1. Use one navigation model and a consistent location for the language menu (session-settled: user-directed — selected over separate English and translated menus). Use the existing header with responsive actions, a menu for narrow displays and a keyboard-operable language disclosure. Share the footer, with local copy and clearly identified English resources.
- KTD2. Prefer approved native pages. Display English articles in the chosen interface if no translation exists (session-settled: user-directed — selected over suppressing old content or automatically translating it). Resolve eligibility from the existing server approval checks and give clients only the public route inventory. On English resources with no counterpart use a validated `lang` parameter. Keep the content language English and use explicit language tags on interface copy. Preserve the source canonical. A query parameter must never authorize draft access or become an SEO alternate.
- KTD3. Reuse static route generation for shared sections. Provide language-specific guide and topic directories, trip planning, tools and saved access. Keep English pagination intact, with access to the same inventory across languages. A translated list can group native results and label additional English articles. Avoid thousands of duplicate English exports. Source-backed translated pages have reciprocal alternates. Utility or private pages stay outside the sitemap. The existing export budget and release checks decide the feasible shape.
- KTD4. Hide the public discussion entry and keep account access (session-settled: user-directed — the owner reconsidered hiding My Account to retain saving). Treat discussion visibility independently from the connection used by saved guides. Leave a direct `#discussion` route to restore existing conversations. Use the existing account service and the current saved list, with a localized account entry and a link to the English management page. No login wall for local use.
- KTD5. Scope outbound links to genuine public routes. Keep only share parameters that pass existing tool-specific validation. Retain known public location fragments when meaningful. Never carry arbitrary user text, tokens, untrusted redirects or tracking fields across a language switch. Existing page and campaign measurement rules remain in force.

### Assumptions and evidence

The language of a previous article and the language of its controls can differ. A mixed-language list identifies English items before the click. The main action for My Account can share a destination with the saved list as long as it opens the account section directly. Keep approved translated articles and the English originals intact. The current guide registry and [translation process](../operations/LOCALIZATION.md) govern availability. The approved [postcard design](../intent/TRAVEL_EDITORIAL_DESIGN.md) governs the visual treatment.

### Risks and recovery

Empty language selections, stale translations, long labels, direct visits, navigation before script loading, the browser Back button, offline saves and unreachable account services need explicit checks. Keep a working initial server-rendered menu and English page. Retain previous URLs. Revert the static release if it breaks entry or saving. Re-enabling forum discovery must not require recreating any record.

---

## Implementation Units

### U1. Language and route selection

**Goal** — R1–R3 and R6. No dependencies.

**Files** — `lib/i18n.ts`, `lib/localized-content.ts`, `lib/localized-seo.ts`, `lib/seo.ts`, `lib/share-card-url.ts`, `lib/edition-routes.ts`, `components/localized/Edition.tsx`, `data/localization/`, `tests/localization-contract.test.ts`.

**Approach** — Separate the availability of a localized interface from publication approval. Add a typed route resolver and interface locale provider for shared links. Do not duplicate editorial payloads in the header. Reuse the existing localized page registry. Maintain noindex and preview isolation.

**Tests** — Prove each real translation, same-resource English fallback, invalid or duplicate language, approved calculator query, unsafe query, missing translation and English return. Exercise links in a fresh browser tab and after reload.

### U2. Shared header, language chooser, search and footer

**Goal** — R1–R3, R5–R6. Depends on U1.

**Files** — `app/(english)/layout.tsx`, `app/[locale]/layout.localized.tsx`, `app/[locale]/frame.tsx`, `components/Header.tsx`, `components/Footer.tsx`, `components/Search.tsx`, `components/localized/LanguageMenu.tsx`, `components/site/Icon.tsx`, `lib/constants.ts`, `app/experience.css`, `scripts/generate-search-index.ts`, `tests/e2e/discovery.spec.ts`.

**Approach** — Use the same header and language order on each page and remove the older duplicate controls. Search approved translations and the English catalog. Keep retry, keyboard shortcuts, pointer and focus behavior. In the independent account and shared itinerary shell in `workers/community/src/index.tsx`, replace both public Community menu entries with Saved guides. Preserve existing authentication and moderation routes. Reuse the current brand assets.

**Tests** — Compare all eight editions at four widths. Open and close both menus, search by translated and English title, check Escape, menu focus and the language choice on a deep link.

### U3. Guide, planning and destination directories

**Goal** — R2–R3 and R6. Depends on U1.

**Files** — `app/[locale]/blog/`, `app/[locale]/destinations/`, `components/localized/LocalizedHome.tsx`, `components/localized/LocalizedDestinations.tsx`, `components/localized/LocalizedPostcards.tsx`, `components/localized/LocalizedLibrary.tsx`, `components/site/GuideLibrary.tsx`, `app/(english)/blog/category/`, `lib/taxonomy.ts`, `data/localization/`.

**Approach** — Use the existing taxonomy and published inventory. Retain translated titles and card imagery when approved. Present English-only guides and cities as accessible alternatives. Connect home sections and topic links directly to the relevant directory.

**Tests** — Compare published guide IDs and cities, including an English-only city, a translated destination, a topic with few translations, a paged listing and a return to the selected postcard.

### U4. Travel tools

**Goal** — R1–R3 and R6. Depends on U1.

**Files** — `app/[locale]/tools/`, `app/(english)/tools/`, `components/localized-tools/`, `components/site/TravelTool.tsx`, `components/site/TripFinder.tsx`, `components/site/ItineraryBoard.tsx`, `lib/tool-share.ts`.

**Approach** — Translate the directory and shared planning controls. Prefer native practical tools and preserve the existing results, input bounds and itinerary. Clearly label English-only material and older quizzes. Keep the secure account action available.

**Tests** — Open each tool from a translated directory. Switch languages with a valid public calculation and invalid parameters. Use the latest confirmed public result when it supersedes the initial link. Verify changing a 17-journey result to 13 journeys before switching, including from an empty initial URL. Never transfer private notes or unsent form edits. Confirm itinerary and saved state survive without sending private data.

### U5. Save and account access

**Goal** — R2, R4–R6. Depends on U1.

**Files** — `app/(english)/saved/page.tsx`, `app/[locale]/saved/page.localized.tsx`, `components/site/SaveButton.tsx`, `components/site/SavedGuides.tsx`, `components/localized/LocalizedGuide.tsx`, `lib/saved.ts`, `tests/e2e/saved-retirement.spec.ts`.

**Approach** — Use the existing stable ID and account contract. Make browser-only saves, confirmation, failures and recovery visible. Resolve saved titles and links for the chosen edition, and retain unavailable items. Display account-only entries without persisting them as guest data. Honor the latest removal or undo when an older account response arrives. Preserve all valid entries through the next write. Distinguish local saving from local removal when signed out, and explain that signing in does not upload older guest saves. Link directly to account controls without promoting the forum.

**Tests** — Save a translated article and reopen the same item in English. Check signed-out, unavailable and authenticated API fixtures, remove/undo, repeated input and stale items. Reopen as a guest and as a different member. Exercise 301 saves, another edit, a delayed refresh and a signed-out removal. No real member writes during tests.

### U6. Article chrome and discussion visibility

**Goal** — R1–R2 and R4–R6. Depends on U1 and U5.

**Files** — `app/(english)/blog/[slug]/page.tsx`, `components/site/GuideCommunity.tsx`, `components/site/ShareActions.tsx`, `components/site/NextSteps.tsx`, `components/site/PlaceMap.tsx`, `components/localized/`, `tests/e2e/traveler.spec.ts`.

**Approach** — Keep body, heading, address, evidence and current English metadata. Adapt common controls and onward links. Preserve correction, save and planning paths. Keep account services active and article discussion dormant on an ordinary visit.

**Tests** — Verify no default forum action or community request on an article. Open the existing deep-link state and test draft restoration, read-only failure and retry. Confirm the address and share controls, article navigation, and analytics exclusions.

### U7. Verification and publication

**Goal** — R1–R6. Depends on U1–U6.

**Files** — `scripts/verify-localized-export.ts`, `scripts/verify-export.ts`, `tests/e2e/localization.spec.ts`, `tests/e2e/traveler.spec.ts`, `docs/operations/LOCALIZATION.md`, `docs/roadmap/COMMERCIAL_REBUILD.md`.

**Approach** — Extend static and browser checks to the final path list. Reset the internal screenshot position without animated scrolling while keeping the top-position assertion. The 768px job finished within seven seconds of the CI timeout. In a 32-pair local comparison the immediate reset produced identical screenshots. Keep every actual interaction and assertion.

**Tests** — Recheck counts, full browser matrix, archive, production checks and delivery records. Distinguish first-load, visible, connected and authenticated states. Check the separate Worker menus at both widths and verify that deployment independently. Report any remaining Worker navigation if authorization is unavailable.

---

## Verification Contract

Run the project build, design sync, community checks, actual anchor and translation audits, media checks and four-width Playwright cases. Review each changed route at 320, 390, 768 and 1440px, including menus, empty/error states and save workflows. Record evidence privately. Check file growth at 14,000 and retain the 16,000-file limit and the framework files. Confirm the deployed revision on the real domain with ad and analytics requests blocked in synthetic visitor tests.

---

## Definition of Done

All eight editions expose the same navigation and accessible language switching. Approved translations and English-only content can both be reached. A reader can save, find, open and remove a guide across languages. Public menus have no Community entry. Existing member data, account-management access, guide URLs, reservation evidence and indexing eligibility are preserved. Report any separate Worker or credential constraint without treating local tests as a live service deployment.
