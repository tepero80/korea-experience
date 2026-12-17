---
title: "Measure the 90-day campaign in page views - Plan"
type: feat
date: 2026-12-17
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Measure the 90-day campaign in page views

## Goal Capsule

The owner set a target of one million daily page views and KRW 100 million monthly advertising revenue through March 16. Align the existing private dashboard and operating instructions with that decision. Preserve the separate historical visitor series. Stop scoring when the evidence does not identify the metric, scope or dates.

## Product Contract

### Requirements

- R1. Show the latest eligible Korean day’s GA4 page views and the seven-day mean, the prior week's mean and progress toward one million. Use page views for all campaign checkpoints. Preserve the final March 10–16 mean and the independent February 15–March 16 Pacific revenue test.
- R2. Preserve explicit zeros. Exclude old active-user captures, ambiguous headers, wrong hosts, partial weeks and provisional observations from page-view claims. Retain separate dated audience observations and keep operational evidence private.
- R3. Give the new Mac daily and weekly runs a shared decision record. Distinguish a scheduled run, an actual release and a confirmed social post. Respect existing reservations, deadlines and spending limits.

## Planning Contract

- KTD1. Use the existing apex-filtered daily GA4 report in `scripts/reporting/growth-90.ts` with the same page-view metric already read for the 28-day totals. Check headers, provider metadata and dates against the capture before scoring. Leave `growth-goals.ts` visitor benchmarks intact. Never mix individual dates from API and browser windows.
- KTD2. Keep the contract of `growth-observations.json` additive. Read explicit daily page views separately from any old user rows. Compare full adjacent weeks. Suppress percentage change for a zero denominator. No changes to ad contracts, site tags, provider access or publication permissions.
- KTD3. Use the two registered Mac tasks and the closing report. Store the working strategy and dated decisions privately. Existing release and content checks still apply. Windows tests have no operational role.

## Implementation Units

### U1. Measure and display campaign views

Covers R1 and R2. Update the existing private summarizer, Markdown and their focused tests. Compare API fixtures and dated browser rows. A million active users alone must leave campaign progress unknown. An explicit zero must remain visible. No new provider calls or public output.

### U2. Align operating instructions and verify handoff

Covers R3 and uses U1. Update the roadmap, measurement guidance and maintenance instructions with the current Mac workflow. Verify the project, thread, cadence, dates and local evidence. Record the opening strategy and the first decision date. No replay of today's release.

## Verification Contract

Run focused Node tests for campaign, dashboard, period performance, operations and legacy goals. Use the offline dashboard on private observations. Check dates, capture lag, metric separation, privacy, final settlement, duplicates, thresholds and missing data. Check the change scope and review the diff. Check next runs on this Mac without simulating successful execution.

## Definition of Done

The private report distinguishes GA4 page views from users and AdSense page views. Weekly decisions are available to subsequent daily runs. Registration, delivery, access limitations and actual measurements are reported separately.
