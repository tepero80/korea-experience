# Measurement contracts and evidence

## Optional analytics

On public `https://koreaexperience.com` routes, the site queues a single page view per navigation with analytics storage denied until a choice is made. Accepting enables analytics cookies and site interaction events. Essential only stops Google Analytics. Google may model traffic from cookieless signals when eligible. Check reporting identity and coverage before comparing active users across changes in measurement.

Event schemas accept known public IDs, tool names, categories, relation types and coarse search intent. Raw searches, names, email, post text, private plan data and arbitrary properties are excluded. URL query/hash fields are removed; external referrers are reduced to origins. Community, account, callback, moderation and sharing-token routes are excluded from this tracker.

Storage/tag exceptions must not interrupt saving, calculating or sharing. A failed persistence attempt revokes an earlier acceptance in the current view. Analytics consent and Google's advertising CMP are separate choices. Preview/synthetic runs must not send real provider events.

| Event              | Qualification                                                                                                        | Interpretation                                                   |
| ------------------ | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `page_view`        | Eligible public loads and path changes across all eight editions. Accepting after a cookieless view adds no second view.                 | The queue confirms local dispatch only.                         |
| `guide_engaged`    | At least45 visible seconds after consent plus reaching the article midpoint; once per mounted guide                  | A defined reading signal, not proof of comprehension             |
| Discovery clicks   | User activates a homepage or guide discovery link after consent                                                      | Entry clicks by source page and action type                     |
| `tool_start`       | First focus/action that can queue after consent, once per mounted tool                                               | Tool interaction, not necessarily a new person/session           |
| `tool_complete`    | First successful calculation; first itinerary addition/edit; first checklist item checked; rain area/priority change | First useful result milestone per mounted tool                   |
| `tool_recalculate` | Subsequent successful result updates in that same mounted tool                                                       | Repeat edits/calculations; excluded from first-completion totals |
| Share events       | Copy, native handoff, channel click or card download, separately                                                     | Not proof of social publication or recipient visits              |

Do not divide all-time event counts into a unique-user funnel. Analyze compatible sessions/users, eligible starts, date windows and consent coverage. Route reloads/mounts can produce another milestone. A local queue assertion is not GA4 DebugView or Data API receipt. Keep actual receipt verification separate and exclude identifiable test traffic from growth conclusions; do not create irreversible data filters without evidence and approval.

## Advertising and measurement coverage

The December 17 edition release extends the December 16 English reporting change to translated public paths. Compare like periods after the recorded production deployment. Keep locale prefixes, remove query strings and fragments and withhold optional interaction events until analytics acceptance. No choice uses denied analytics storage. Essential-only stops further GA4 collection. A queued event does not prove provider receipt. Keep true translated paths separate from an English page displaying localized controls.

A standard responsive unit follows planning links on approved translated guides. Editorial home, destination, useful guide collections and public planning tools can host one unit outside interactive content. Omit units on incomplete or preview translations, private itinerary boards, shared results, saved lists, account pages, pure navigation and error states. Do not test ad clicks. Confirm both the isolated request and actual delayed publisher reports. Monitor ad coverage, mobile viewability and reader outcomes by release period.

Use the validated AdSense period total when supplied. Daily USD amounts are rounded separately. Reconcile the page-view count before trusting a period total. Keep estimates, settled revenue and direct contracts separate.

## Official reporting

For broader traffic trends, compare visits and page views from the existing Cloudflare Web Analytics
site for `koreaexperience.com`. Keep the exact reporting window, hostname and bot filter with the
observation. Cloudflare Web Analytics defines a visit by the entry referrer and uses a browser
beacon. GA4 active users are consented people estimates. Cloudflare's edge request and unique-IP
totals include other traffic and have a separate operational purpose. Preserve these scopes when
checking whether an apparent GA4 drop also appears in browser visits or search clicks. See the
[Cloudflare visit definition](https://developers.cloudflare.com/web-analytics/data-metrics/high-level-metrics/).

### Browser and server counts

`npm run metrics` reads two independent aggregate datasets using the local Wrangler session. Keep the repository's official Wrangler installation under `workers/community` available on the reporting machine. Each run checks for a single account and sends read-only GraphQL queries to Cloudflare. Do not configure deployment credentials in Pages or expose them in the browser. The command saves only counts, mean sampling intervals, dates and reporting scope under `.private/reports/`. The [campaign dashboard](../../scripts/reporting/growth-dashboard.ts) reads this snapshot offline. Inspect the capture timestamp before interpreting cached data. Use dated metrics files to recover earlier successful observations.

- Browser visits and page views come from Web Analytics (`rumPageloadEventsAdaptiveGroups`, bot flag 0). Use the provider-managed beacon once. Check browser document responses for the snippet before adding any tag. The beacon depends on JavaScript. A visit is an entry, including a direct arrival. See the [visit definition](https://developers.cloudflare.com/web-analytics/data-metrics/high-level-metrics/).
- The server count uses `httpRequestsAdaptiveGroups` at Cloudflare's edge. A hostname alone can include both the production zone and a Pages zone. Require one matching zone from the production health Worker and dynamic HTML within the last seven complete Korean days. If ambiguous, leave server data unknown. Count external GET requests that received HTTP 200 HTML on the apex host in that zone. Exclude verified bot categories, unknown browsers, headless test agents and owner health checks. Some automation, repeat loads and prefetches remain. A person leaving before scripts run can generate a server request. An in-page navigation or cached view can produce no new document request.
- Both select the public home, guide, destination and tool routes across editions, plus the English about, privacy and editorial policy pages. Omit itinerary boards, saved lists, account and API traffic. The filters apply to the reporting query. They do not change Cloudflare's own processing. Never query individual client identities, full URLs, cookies or referrers for these counts.
- Today through capture and yesterday are early observations. The settled day and seven-day windows use the GA4 Korean campaign cutoff. The two 28-day windows use the GA4 acquisition report dates. Read the exact dates printed for each period. Do not add them to GA4 or treat the gap as a number of lost visitors. Check [adaptive sampling](https://developers.cloudflare.com/analytics/graphql-api/sampling/) before interpreting differences. A missing row stays unknown. Server data does not span two consecutive 28-day periods in one query on this setup. Use a matching earlier dated 28-day snapshot when available.

For release verification, use a non-scripted GET with a unique owner health-check label. Check Cloudflare's server aggregate for that specific label and request window separately from public traffic. Never include this diagnostic in the readership total. Verify a real browser signal using the provider reports and a local isolated test that blocks outgoing measurement and ad requests.

### Manual Cloudflare visit observations

Use the existing signed-in Cloudflare Web Analytics site, open **Visits** and leave the series at **All**. Use `Host equals koreaexperience.com`, `Exclude bots equals Yes` and `GMT+9`. For each run, take the last fully settled date from the GA4 window in `growthGoals.visitors.window.endDate` or use four calendar days before today's Korean date. Observe that day, the same weekday seven days earlier, and the two adjacent seven-day periods ending on those dates. Open **Absolute time range** for each period and use midnight at the start and midnight on the day after its inclusive end. Confirm the exact range and refreshed **Total visits** before recording. A daily bucket from a wider chart may have a different boundary.

Save the four observed totals in `.private/reports/cloudflare-visits-latest.json`:

```json
{
  "source": "Cloudflare Web Analytics dashboard",
  "hostname": "koreaexperience.com",
  "timeZone": "Asia/Seoul",
  "excludeBots": true,
  "observedAt": "2026-11-24T00:00:00Z",
  "observations": [
    { "startDate": "2026-11-20", "endDate": "2026-11-20", "displayedVisits": "123" }
  ]
}
```

The example includes one synthetic range only. Copy provider display text as shown, including abbreviated totals such as `1.55k`. Weekly changes and daily averages based on abbreviated values are approximate. Leave missing ranges absent. If the dashboard is inaccessible, preserve the previous capture and record the access problem. `npm run metrics` keeps the manual observation under `growthGoals.cloudflareVisits`. This legacy view has a different scope from the automated `cloudflare` section. Since December 27, the visitor target uses daily GA4 `totalUsers`. Page views remain a separate diagnostic.

The local reporting project is separate from public sign-in. Scopes are exactly GSC, Analytics and AdSense read-only; OAuth permissions themselves can cover reports the owner can access. Code further restricts requests to `sc-domain:koreaexperience.com`, GA4 property522514411 with exact apex-host filter and AdSense `accounts/pub-7793293419727384` with apex-domain revenue filter. No write, billing or public-login scope is requested.

Use the official `google-auth-library` and follow the [platform setup instructions](SETUP.md) for protected credentials. Windows uses user DPAPI and a current-user-only ACL for `.private/integrations/google-reporting`. No credentials belong in Git, command arguments, logs, Worker bindings or browser storage. The downloaded Desktop JSON is transient setup material; protect it promptly and remove the task-created plaintext copy after confirmed encrypted storage. Never print provider errors that may contain tokens.

Commands:

```text
npm run reporting:authorize -- --authorize --client-json=<downloaded Desktop JSON path>
npm run reporting:refresh
npm run metrics
```

The setup helper uses a random-port127.0.0.1 callback, PKCE S256 and state; it does not open a browser automatically. The owner approves the three read scopes. External Testing refresh credentials generally expire after seven days for these scopes; do not describe that as durable maintenance. Follow Google's supported personal-use/verification rules and hand security warnings to the owner. A separate process must force refresh and all three reports must return observed data before connection acceptance.

Reports save only under ignored `.private/reports`, with current and previous adjacent28-day windows and a3-day freshness buffer. GSC Web final reports use Pacific dates and remain top-row/privacy-limited after pagination. GA retains hostname filters, timezone, threshold/sampling metadata and quota. AdSense revenue explicitly uses USD and Google's reporting timezone, kept separate from account-home browser cards. Pages join to stable content IDs; a missing row is not zero demand. API failure/expiry/quota is unavailable, never zero activity or policy-clear.

Search Console sitemap observations record the provider's last download, pending status, warnings and errors for the approved property. Compare Google's downloaded version with the current public sitemap. Sitemap submission counts and HTTP responses do not establish which URLs Google has indexed.

The `discovery` field in the private metrics report summarizes the existing apex GA4 public events report for each window. On the homepage, `home_first_trip` is the planning guide entry, `home_destinations` jumps to the photo grid, `home_destination` opens a city hub from the grid, and `home_all_destinations` opens the complete directory. From a guide, `guide_first_trip`, `guide_more_planning`, `guide_destination`, and `guide_destinations` open the first-trip guide, planning category, related city hub, and complete directory respectively. Existing editorial next-guide relationships remain in `related_guide_click`.

Use the provider's `eventName` and `pagePath` dimensions and `eventCount` metric to drill into a source guide. The discovery events send only the sanitized source page context. These counts describe where consenting readers choose to go and may include more than one click per reader. A missing event row is `null`. Treat `partial` windows as incomplete when the API reports thresholding, sampling, grouped rows or truncated retrieval. Evaluate the first full post-release windows after the reporting freshness buffer so a window spanning deployment does not appear to represent a full period on the new design.

An active comparison in `.private/reports/growth-comparison.json` adds two adjacent post-release weeks and selected canonical guides to the existing `npm run metrics` checks. Each source waits for three full days in its reporting timezone after the period ends. The report keeps finalized search and consented analytics separate and preserves missing rows. A comparison can support a decision about growth, subject to coverage and sample size.

Use `.private/reports/growth-expansion-comparison.json` for the additional 50-guide release. Take its date from the last new guide’s verified public release and list all 50 canonical guide paths. The same weekly metrics run reports this comparison separately as `growthExpansion`. Its search landing data are limited to those paths. Analytics totals and the separate AdSense daily goal report cover the site.

### Legacy comparisons

Every `npm run metrics` run retains `growthGoals` in the timestamped private report and in `metrics-latest.json` for historical comparisons. The former 10,000 daily visitors and US$100 daily ad revenue benchmarks do not determine the 90-day outcome. GA4 uses `activeUsers` per date for the exact apex hostname in Asia/Seoul. Treat it as an audience estimate with consent and analytics coverage limits. AdSense uses domain/date estimated earnings in USD and page views in America/Los_Angeles. Its weekly page RPM divides the sum of earnings by the sum of reported page views and multiplies by 1,000. [GA4 data schema](https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema) · [AdSense reporting](https://developers.google.com/adsense/management/reference/rest/v2/accounts.reports/generate)

Each provider gets its own rolling 28-day window after three full local days have passed. Read each series with its stated dates and coverage. The report shows the latest eligible day's target gap and compares it with the same weekday a week earlier. It also compares the latest seven days with the previous seven. A weekly audience average is a mean of daily active users. Weekly averages and counts of goal-reaching days require all seven daily values. Missing rows, wrong units or dates, duplicate days, and GA4 sampling or thresholding leave affected results unknown. Report access failures stay `unavailable` and preserve the previous successful API read separately. Recurring checks use the existing scheduler and local reporting environment.

Pagination is bounded at100,000 rows and explicitly partial when capped. Actual URL inspection describes Google's indexed version, not a live crawl or indexing request. Unknown backlinks and first-public dates still block retirement. Keep dated browser snapshots as supplementary evidence rather than silently merging periods/scopes.

The due inspection report compares Google's last recorded crawl with the latest verified release for each URL. Read the crawl and index findings together. At the 28-day review, prioritize guides where Google reports a crawl after deployment and a continuing exclusion. Keep missing release dates, unavailable reads and older crawls separate from that review queue.

## Private growth report

The two 28-day reports show GA4 active users for each whole period, page views, popular English guides and search totals separately. The ranking accepts only published slugs from the catalog. Compare dates, region, hostname and the consent regime before interpreting changes. The weekly growth multiple uses the eligible seven-day average and time left until the last assessment. It is a calculation of the pace required.

Review the [AdSense platform and country dimensions](https://developers.google.com/adsense/management/metrics-dimensions) separately. Each segment's RPM uses 1,000 times its total estimated USD earnings divided by its total views. Absent or truncated evidence stays unverified. These breakdowns share the comparison windows and do not determine campaign earnings.

The export check saves measured image widths to `.private/reports/guide-image-preview.json`. Check rendered cover photos, generic site cards and per-guide link previews separately. A large-image directive or a wide card cannot prove Discover distribution.

The visitor challenge runs from 2026-12-28 through 2027-01-28. Historical dashboard file names remain compatible. These figures are objectives. Read the measured result, gap and evidence warnings in `.private/reports/growth-90-latest.md`. The adjacent JSON file contains the same assessment for local analysis. Both stay out of Git and the public export.

- `npm run metrics` requests official reports, updates the dashboard and retains `growth90` and the underlying `growthReports` in dated private metrics. Access errors leave the source unavailable. Last successful reads retain their own dates.
- `npm run growth:dashboard` rebuilds only the two dashboard files offline. It reads the latest metrics, optional `growth-observations.json` and optional `growth-operations-latest.json` under `.private/reports/`. It never refreshes authorization or alters the input files. Run this after recording authenticated observations or changing the operations ledger.
- The report distinguishes new guides, improvements, social posts, submitted URLs and verified indexing among submissions. Indexing needs a dated observation. Submission alone establishes no index status.

### Visitor goal from December 28

Use the apex-host, calendar-date rows of GA4 [total users](https://support.google.com/analytics/answer/12253918) in Asia/Seoul. The 1,000,000 target applies to one day. Track the earliest eligible crossing, the peak and January 28 separately. The final seven-day mean covers January 22–28. Distinct users for the whole week require a separate report without the date dimension. Consent, devices, modeling and automated previews limit any estimate of people.

`growthReports.visitors` is independent of the older page-view series. A missing visitor series, ambiguous or duplicate day, scope mismatch, truncated, restricted, thresholded or sampled report cannot be replaced by page views or old active-user records. Keep a measured zero. A missing day invalidates that weekly mean. The most recent three complete local dates are provisional. The final window becomes eligible on February 1 KST. Revenue and page views remain diagnostics and cannot change visitor success.

The English leave-by calculator records no input values. Its worked examples emit `leave_by_example` separately from a submitted personal calculation. With opt-in, inspect `tool_start`, `tool_complete`, `tool_recalculate`, `share_copy` and `share_card_download` on `/tools/leave-by`. The fixed `leave_by` labels are separate from `ke90`. Match the campaign, source, medium, content and landing page in the same session-scoped observation. The Instagram directory link is a handoff. Do not count it as proof of an external profile visit. A group-card link opens a fresh calculator with no schedule in the URL.

The dashboard compares each dated milestone with the measured daily count. The separate hourly dashboard is stored at `.private/reports/sprint-latest.html`. The ke31 attribution rules require a known source, medium, campaign, public code and matching /play landing. Pending or unverified checkpoints require evidence before acting. Review finalized GSC Web totals and GA4 [session channel groups](https://support.google.com/analytics/answer/9756891?hl=en) over the existing two adjacent 28-day windows. Keep manually dated periods separate. Compare requests, matches, impressions and provider-wide [Active View metrics](https://developers.google.com/adsense/management/reference/rest/v2/Metric) for the same domain and dates before diagnosing delivery. A failed delivery read leaves the revenue assessment independent. Never test by clicking live ads.

### Optional authenticated observations

Record only reports actually seen in a signed-in dashboard. Each top-level section is optional. Use UTC timestamps ending in `Z`, inclusive provider dates in `YYYY-MM-DD`, exact numeric values and the stated scopes. Omit unavailable fields. Keep private identifiers, source files, advertiser names, tokens, user data and raw queries out of tracked files. Preserve evidence and previous snapshots privately.

| Section in `growth-observations.json` | Required fields |
| --- | --- |
| `ga4` | `observedAt`, `hostname` equal to `koreaexperience.com`, `timeZone` equal to `Asia/Seoul`, and `days` with one `date` and `pageViews` per day. Include seven consecutive dates for a mean and 14 for the comparison. Optional `activeUsers` stays separate. Legacy user-only captures cannot score the campaign. Optional `channels` has `startDate`, `endDate` and `rows` containing an English default `channel`, `sessions` and `engagedSessions` per group. |
| `gsc` | `observedAt`, `site` equal to `sc-domain:koreaexperience.com`, `timeZone` equal to `America/Los_Angeles`, `startDate`, `endDate`, Web `clicks`, `impressions` and optional `position`. |
| `adsense` | `observedAt`, `domain` equal to `koreaexperience.com`, `timeZone` equal to `America/Los_Angeles` and `currency` equal to `USD`. Supply `days` with `date`, `estimatedUsd` and `pageViews` for all 30 dates, or a single domain `period` with `startDate`, `endDate`, `estimatedUsd`, `pageViews`, optional `impressions` and `activeViewPercent` from 0 to 100. |
| `fx` | `date` inside the scored 30-day window, positive `krwPerUsd` and the public `source` of the rate used. No default exchange rate applies. |
| `direct` | `observedAt`, `startDate`, `endDate` and `earned`. Consolidate confirmed amounts into one row per opaque `advertiserId` with positive whole `earnedKrw` and `status` equal to `confirmed-earned`. Empty, duplicate and unconfirmed-only records leave the direct total unknown. |

When API access is unavailable, only eligible observations for the matching scope and dates can substitute for a full series. Provisional captures remain provisional even after time passes. Reopen the report after settlement to obtain fresh evidence. In particular, keep the December 9–15 audience baseline and November 16–December 15 domain baseline dated separately from the January goal.

## Performance and social evidence

The isolated Lighthouse job measures three cold mobile and desktop runs for home, a guide and the budget tool. Retain version/profile/time, raw reports, median and range. Local static export, blocked ads/analytics and simulated network/CPU differ from production users. Lab TBT is not field INP. Field CWV and repeat-use evidence require elapsed real traffic.

Tool HTML metadata and1200×630 cards have export/fingerprint guards. Downloaded feed/story QR tests must decode the actual composed image and reopen validated public inputs. DOM metadata and a browser-visible card are not a certified Facebook/LINE/WhatsApp/X renderer; keep platform-rendered preview observations separately dated. Do not add unverified social accounts.
