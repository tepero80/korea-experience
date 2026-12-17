---
title: "Anonymous browser and server traffic reporting - Plan"
type: feat
date: 2026-12-17
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Anonymous browser and server traffic reporting

## Goal Capsule

Surface visits that GA4 can miss before a choice or an early exit. Use the existing Cloudflare Web Analytics measurement and independently aggregate HTTP requests at the production edge. Keep the site static and free. No user identifiers, consent changes or additional tracking tags.

## Product Contract

### Requirements

- R1. Show Cloudflare browser page views and visits separately from server HTML requests and GA4 users. Do not sum these measures or claim unique people. Label sampling, automated traffic and coverage limits.
- R2. Count successful public document GET requests even when browser scripts do not run. Use the apex host only, exclude private surfaces, verified bots, unidentified browsers and monitoring requests from the production estimate. Do not store IPs, cookies, query strings, raw request data, identifiers or credentials.
- R3. Integrate private reports with the existing daily metrics command and Monday decisions. Use dated Korean windows. Compare prior periods when available. Missing access, errors and missing rows must stay unknown. Preserve successful evidence and existing Google reports.
- R4. Publish the measurement explanation on the site. Check the actual deployed beacon and both live sources. Distinguish a browser signal, a server response, an operator check, and an actual reader count.

## Planning Contract

- KTD1. Verify a single provider-injected beacon using browser document requests. A generic HTTP client may receive none. Retain the existing provider integration and independently query Cloudflare's server-side HTTP aggregate. This avoids a new Worker and per-request quota costs on the delivery path.
- KTD2. Use the Mac’s existing Wrangler session with the fixed official Cloudflare GraphQL endpoint and only aggregate fields. Confirm read access for both sources at each run. Respect the RUM and HTTP time limits. Keep current-day counts provisional. Preserve the existing manual snapshot separately.
- KTD3. Restrict the source, content type, status and automated traffic at the provider. Carry only aggregate counts and sample interval into the private records. Never trust partial responses following provider errors. A missing counter must not interrupt scheduled publication. Keep the main GA4 target unchanged and the three measures independent.

## Implementation Units

### U1. Read and verify production aggregates

Covers R1 and R2. Implement the Cloudflare adapter under scripts/reporting and test time boundaries, filter behavior, sampled or missing results, redaction and reporting failure with synthetic fixtures.

### U2. Integrate the report and release

Covers R3 and R4 using U1. Integrate with scripts/fetch-metrics.ts and the existing private growth report. Record the operator contract, the privacy page and a dated release. Use the existing GitHub and Cloudflare delivery path. Preserve existing permissions and scheduled jobs.

## Verification Contract

Check the local tests, export and changed privacy surface. Verify the deployed commit and public response. In an isolated browser without a choice, verify one existing beacon and prevent test events or ad requests reaching live counters. Confirm provider-side browser totals from actual traffic. Use a labeled non-JavaScript health probe excluded from readership. Query a separate bounded aggregate for the exact probe label and time range. Report HTTP success separately from provider observation. If sampling hides the check, leave receipt unconfirmed. Test that no request secrets or private metrics are exported publicly.

## Definition of Done

The deployed explanation matches actual behavior, both sources produce dated separate private results, the no-JavaScript check is documented and weekly operations have usable evidence. No live website or OAuth credential depends on a new service, plan or scheduled job.
