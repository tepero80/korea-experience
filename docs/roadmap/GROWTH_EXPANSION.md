# Korea Experience growth expansion

For the campaign starting December 17, 2026, use [the 90-day operating targets and release process](GROWTH_90_DAYS.md). The November benchmarks below are historical.

Owner scope confirmed on 2026-11-23. This expands the existing visitor recovery goal and uses the publication, photo-rights and production checks in [Traveler Experience Upgrade](TRAVELER_EXPERIENCE_UPGRADE.md).

## Delivery and business targets

- Publish 60 new English guides with distinct travel questions, useful decisions and stable indexable URLs. Track new guides separately from updates and integrations. Count a guide after its exact production response has been checked.
- Expand the destination directory from three published hubs to approximately 15, with useful routes through guides, places and tools. Keep the current Seoul, Busan and Suwon URLs.
- Use a licensed photograph of the actual subject as each new guide's representative image. Verify provenance, attribution, commercial reuse, alteration terms and a distinct original. Use additional contextual photographs for route choices, confusing entrances, relevant terrain and other steps a reader benefits from seeing. Give each photo useful alt text and a caption where its context or date matters.
- Build relevant entry routes from search, destination and guide pages. Check share cards, excerpts and navigation so a visitor who starts on a single guide can solve a larger travel task.
- Prepare an ad placement test under the existing consent and measurement rules. Preserve mobile reading and task completion when evaluating potential gains.

The business targets are **10,000 visitors per day** and **US$100 in daily AdSense revenue**. Delivery acceptance requires the guides, hubs and growth operations to be deployed and verified. Report progress toward the business targets using actual observations. Record the scope and consent limitations of GA4 audience estimates, separately from Search Console search clicks and AdSense page views. Use the AdSense site report and its reporting timezone for the revenue target. [Google's page RPM definition](https://support.google.com/adsense/answer/112030?hl=en)

## Destination candidates

Organize the directory for trip planning and publish a hub after its routes, photography and coverage are verified. The initial shortlist contains 15 destinations. Choose launch order by travel demand, source availability and existing useful coverage. Confirm overlaps with the catalog before assigning new slugs.

| Area | Destinations | Candidate guide clusters |
|---|---|---|
| Capital area | Seoul, Incheon, Suwon | Airport arrival to the city, central and coastal Incheon, station-to-sights choices, access and weather alternatives |
| Gangwon | Chuncheon, Gangneung, Sokcho & Seoraksan | Rail or bus to a useful first stop, car-free routes, coast or mountain alternatives |
| Southeast | Busan, Gyeongju, Daegu, Andong | Intercity arrivals, market and heritage routes, a realistic one- or two-day plan |
| Central & southwest | Daejeon, Jeonju, Gwangju, Mokpo | Station transfers, family indoor visits, regional food and heritage, port transfers |
| Island | Jeju | Airport transfers, car-free bases and trips, ferry and weather decisions |

Use specific orientation and at least three verified indexable guides before listing a new hub in the directory and sitemap. Use the same published membership rule for directory links, hub metadata and sitemap inclusion. Explain when visitors should connect to a different hub or choose a fallback. Support links back to the relevant destinations from guide pages.

## Production batches

1. Inventory existing signatures by title, coverage, question and canonical URL. Protect established landing pages. Choose each proposed new article only after checking for equivalent content, season, sources, a suitable photo and a practical next step. Repairs to old articles can support a batch and are tracked separately.
2. Publish small verified groups, with up to 20 new articles in one deployment. Adjust the mix to evidence while keeping the total at 60 and building enough depth for each hub. Each group can connect arrival, a base, a route, accessibility or weather decisions, and an adjacent destination or relevant tool.
3. Write the essential answer above the fold. Include verified planning constraints, localized names and maps or useful visual aids when they help. Include an operator link for a changeable decision. Use relevant related links with readable reasons. Export responsive photos and check share cards against the actual destination and conditions.
4. Run the repository's content, media, rendered-link, share card, sitemap and export checks. Check actual 320/390/768/1440 rendering and travel tasks, accessible open and error states, map alternatives and sharing. Push reviewed batches to `main`, match Cloudflare Production to the exact commit and verify the changed routes on the public domain.
5. Record each production URL, publication date, batch, destination, evidence, recovery commit and 7/14/28-day checks. Keep raw provider reports in the private operations directory. Track Search Console acquisition and new/return activity with the existing GA4 and AdSense reporting setup. Report absent or provisional data according to the [measurement contract](../operations/MEASUREMENT.md).

## Revenue and visitor experience

Start from a measured comparison of the current labeled article ad and the same single slot at an earlier, natural section break on eligible long articles. Compare equivalent article, device and audience cohorts, document when the comparison begins, and keep consent and analytics receipt requirements. Prespecify a review date and the needed sample. Check outbound actions, further reading, CLS, requests per page, impressions per page and page RPM. Revert on a material reading or layout regression, or a policy issue. Leave weak evidence as inconclusive. Keep ads outside key answers, maps, safety and costs, interactive tools, and community controls. [Google's placement policies](https://support.google.com/adsense/answer/1346295?hl=en)

## Release tracking

The starting directory had three destinations. Count new articles once each production URL is verified. The release ledger in `.private/reports/growth-expansion-ledger.json` retains individual URLs, deployment IDs, observation dates and evidence. Measure earlier recovery and new batches against their own release dates.

| Batch | Production evidence | New guides in batch | Running total | Published hubs |
|---|---|---:|---:|---:|
| Incheon, Gyeongju, Jeju and Suwon | `e40813f` | 4 | 4 | 6 |
| Daegu and Jeonju, plus Incheon, Gyeongju and Jeju routes | `bfd9fb4` | 8 | 12 | 8 |
| Chuncheon, Gangneung and Sokcho | `77452c0` | 7 | 19 | 11 |
| Andong, Daejeon, Gwangju and Mokpo | `96e9292` | 8 | 27 | 15 |
| Palace evenings, meals by location and concert transport | `fb18e27` | 11 | 38 | 15 |
| Coastal walks, city museums and regional bus routes | `958d5f0` | 6 | 44 | 15 |
| Museums, waterfront walks and regional transfers | `3f3ee07` | 11 | 55 | 15 |
| Jongmyo, Gimpo, Gwangju, Sasang and KSPO Dome | Batch 08 in the release ledger | 5 | 60 | 15 |

The first advertising comparison has three active AdSense URL reporting channels. The current manual slot provides the baseline. Start the placement comparison after comparable page-level data is available and confirm that the placement still protects reading and travel actions.

## First post-launch observations

Use November 24–30 and December 1–7, 2026 as the first two full comparison weeks. Read Search Console and AdSense in their reporting time zone and GA4 in Asia/Seoul, with three full days for each source to settle. The operations ledger joins the published cohort to stable guide IDs. Follow the 7-, 14- and 28-day URL inspection dates for index status and use those reports to investigate technical problems. The individual URL observations establish indexing status independently of traffic.

At the weekly review, check search impressions and clicks by published guide, consented reading and onward actions, share handoffs, and site-level revenue. Review the three AdSense channels for comparable page-level coverage before testing the placement of the single manual slot. Keep the first comparison pending when the sample is too small for a useful decision. Record eventual business-target progress using measured audiences and the site revenue report.

## Next expansion

The owner requested approximately 50 additional new articles, new destination hubs where coverage supports them, and a visual audit of the existing article catalog. Keep this cohort separate from the earlier 60-guide release. Track each new URL and each existing article repair independently. Record evidence, the exact live commit and URL inspection dates in a private release ledger.

- Prioritize questions with observed demand or a clear unmet route decision. Deduplicate against the current catalog by intent and give each new article a distinct decision, source-supported facts and a useful next step. Use search and first-party report coverage to assess demand. Attribute seasonality and alternate routes to evidence or label them as editorial choices.
- Launch a destination where at least three researched guides support distinct real decisions. Its lead scene, plans and onward stops must follow the [photography operating standard](../operations/EDITORIAL_PHOTOGRAPHY.md). Open the map at the right place via verified local addresses and coordinates and confirm the Google Maps, Naver and Kakao links at the points where they appear.
- Run the recurring [growth reporting](../operations/MEASUREMENT.md) after the reporting freshness window. Observe visitors and AdSense with matching provider-specific dates, and separate data availability from below-target results. Keep the daily business targets visible through post-release monitoring.
