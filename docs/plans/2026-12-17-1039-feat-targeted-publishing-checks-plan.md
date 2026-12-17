---
title: "Targeted publishing checks and archive review - Plan"
type: feat
date: 2026-12-17
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Targeted publishing checks and archive review

## Goal Capsule

**Objective** — A small publication runs its own quality checks quickly. Readers keep dependable guides and can still use retained links and saves.

**Authority** — The owner wants a large reduction in time and wants old, unindexed, poor content removed. Apply the evidence and recovery rules in `AGENTS.md`, `docs/operations/MAINTENANCE.md` and `lib/retirement.ts`. Stop a removal when its evidence is missing or it would lose reader value. Uncertain change scope triggers the complete check.

**Delivery** — The implementer owns one integrated change on the existing feature branch and the approved main deployment. Assess each proposed retirement separately. Preserve the earlier production evidence. No new billing or scheduled tasks.

## Product Contract

### Requirements

- R1. Give both the editor and CI one decision about affected work. A single new guide must not run the entire guide library in browsers. Aim to reduce the observed 15 minute local browser pass by at least 90% on the same one-guide change. Measure build and browser times separately.
- R2. Require original evidence, honest media, working links, a useful answer, original hero checks, metadata, four widths, accessibility, interaction and screenshot review for every changed public guide. Keep the global checks that detect collisions, broken links and invalid exports.
- R3. Keep full coverage available manually. Fall back to broad testing when shared rendering or an unclassified change can affect many pages. Avoid repeated testing of an unchanged candidate. Make the selected cases, reason and evidence discoverable.
- R4. Rank older guides using exact submitted URL evidence and actual missing photography, distinguish unknowns, and protect useful text-only guides. Respect the initial 90-day review, the 28 days after a substantive improvement and real reader demand. A separate editorial decision records each confirmed low-value retirement.
- R5. Preserve the verified baseline, account service, shared plans, active campaigns and the normal deploy and review gates. Never strip framework files. Keep operational records private.

### Scope boundaries

The owner’s new direction supersedes routine whole-library browser sweeps for isolated changes. Keep source checks, image inspection, editorial judgment and live deployment checks. Do not create bulk removal jobs or infer zero traffic from incomplete reporting. This work changes how checks are selected, not provider permissions, consent, ad settings or post scheduling.

## Planning Contract

The current workflow runs a build in each of four browser jobs and the lab job, plus four conditional archive jobs. The general journey suite enumerates every editorial record through `getLaunchGuides()` in `tests/e2e/traveler.spec.ts`. The latest release supplied a single-content commit immediately after a card component change, giving real examples of a scoped change and a wider change.

- KTD1. Use the actual Git comparison, including untracked local files and both sides of renames. Use the last verified release locally or an explicit base. For automation compare the original event base and checked-out revision, including multi-commit pushes. Narrow a push only when that base passed the applicable quality workflow. Otherwise include changes back to a verified ancestor or run the broad suite. A cancelled previous push does not validate its commit. A missing or unreliable base must never select a quiet skip.
- KTD2. Classify registry and asset changes together with the guides that consume them. Verify generated outputs against their sources. Keep global uniqueness, route, reference and budget checks in a single clean export. Use the built site and explicit test dependencies to exercise the impacted paths.
- KTD3. The local command performs its build and relevant tests in one run. Record timing and scope alongside evidence. Reuse local passes only when their inputs and outputs still match. CI must prove its own checked-out revision. Never carry cached authorization, deployment proof or remote outcomes across releases.
- KTD4. The archive report is a private shortlist. Require live index inspection for removal, a defensible earliest public observation, recent demand and backlinks, protected journey or seasonal use, dynamic references and an actual editorial reading. Apply the improvement hold before both duplicate merges and standalone removals. Review dates are distinct from publication dates. A missing observation means hold.

## Implementation Units

### U1. Bound the change set

R1, R2, R3 and R5. No dependencies. Implement the selector in `scripts/quality/` and tests in `tests/quality-scope.test.ts`. Compare normalized changed paths and the relevant keys in editorial, media, social and catalog data. Honor exact guide identity and keep ambiguous changes broad. Distinguish documentation, focused publishing and broad verification. Keep one machine-readable plan for local and CI consumers.

1. Cover a draft release, a new file, an edit to article data, a new campaign, mixed changes, shared assets and removals.
2. Check a missing base, multiple commits, untracked work, path changes and unrelated documentation. Cover a cancelled shared change followed by a documentation-only push.

### U2. Test the reader journey

R1–R3. Depends on U1. Reuse the export server, `playwright.config.ts`, the helpers under `lib/` and existing guide-specific assertions. Add `tests/e2e/affected-guides.spec.ts` for selected guide checks. Capture both the initial and expanded views. Give the editor the reviewed article’s evidence and the selected linked surfaces. Keep full suites runnable without a local manifest.

1. Confirm a new guide gets 320, 390, 768 and 1440 pixel views, source and image checks, accessibility, anchors, saving and relevant map and share states.
2. Confirm an existing affected test is preserved and an unrelated guide is omitted. Check the fallback for a broken cross-reference, missing image, stale export and unknown path.

### U3. Connect checks to publishing

R1–R3 and R5. Depends on U1 and U2. Wire `package.json`, `.github/workflows/traveler-quality.yml`, `AGENTS.md`, `.agents/skills/korea-content-operations/SKILL.md`, `docs/operations/MAINTENANCE.md` and `docs/roadmap/GROWTH_90_DAYS.md`. Retain the existing full and performance workflows. Build once for a normal guide release. Verify a changed Worker registry separately. In `scripts/growth/release.ts` verify public consumers of registry and asset changes independently of the publication counts or IndexNow list.

1. Replay the published DDP change against its exact parent and compare selected pages, elapsed time and evidence with the earlier full run. Test a repeat and an invalidated pass.
2. Exercise the broader route on a global change. Check an editorial-only answer change outside the usual health sample and active campaigns. Check the workflow decision, worker gate and actual build. Use one reviewed candidate for deployment.

### U4. Assess and clean the archive

R4 and R5. The evidence review may proceed independently of U1–U3. Use `scripts/growth/coverage.ts`, `scripts/audit-experience.ts` and `lib/retirement.ts`. Add an offline shortlist under `scripts/quality/` with tests under `tests/quality-archive.test.ts`. Preserve private reports and recovery material outside Git. Use the April Pages artifact as dated public evidence for URLs actually present there.

For an eligible removal, repair every inbound reference, record the decision in `data/retirements.json`, preserve the stable identity for saved-item recovery, regenerate the catalogs and validate the correct 404 or equivalent 301 on the real domain. Include affected tests and ownership of removed assets. If dynamic references are uncertain or repair requires an unapproved write, retain the URL and identify the specific gap. Keep dropped pages out of new-publication counts and verify them separately from `scripts/growth/release.ts` which enumerates live additions and modifications.

For superseded generated covers, keep the originals under `assets/legacy-covers/` outside the static export. Use `scripts/generate-routing.ts` to preserve an unused former image address with a reversible redirect to the current image card of the same article. Reject unknown originals, live references or missing targets. This does not change an article's publication status or review clock.

1. Verify missing examples, protected clicks, unverified references, recent rewrites, original public age and useful guides without images cannot become automatic deletions.
2. Test a recent duplicate on days 27 and 28 in `tests/travel.test.ts`. Test a disposable retirement without production data. Compare actual page count and export files before and after any approved deletion.
3. Verify the archived originals and aliases in `tests/legacy-covers.test.ts`. Confirm previous image addresses, precise targets and real guide routes remain usable.

## Verification Contract

Compare a fresh focused run against recorded full results on the same content. Inspect the actual screenshots, selected paths, generated catalogs, test count and final file budget. Deliberately test representative failure modes. For live changes match GitHub, Pages revision, public status, canonical and affected Worker behavior. Record scheduling and publication evidence separately. Keep the test selector independent of the decision to publish.

## Definition of Done

An editor can run one documented command, see why particular checks ran and view the evidence. Local and CI selection agree for the same base and inputs. Each reports its actual comparison. Verify the guide commit alone and the wider comparison that also changes card rendering. CI retains a complete mode. The report lists removals or the concrete protection or missing fact for a hold. No known useful URL is lost. The operator can restore the previous source and release if a live check fails.
