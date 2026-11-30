# Localization releases

English retains its existing URLs. Korean, Japanese, Simplified and Traditional Chinese, Vietnamese, Indonesian, and Thai use the `/ko`, `/ja`, `/zh-hans`, `/zh-hant`, `/vi`, `/id`, and `/th` prefixes. The first release covers the home page, destination directory, 12 destinations, three travel tools, and 13 home-page guides. The other 87 guides in `data/localization/cohort.json` follow in batches of up to 20 source guides.

After the first 33 guides went live, destination recommendation cards and the arrival and itinerary links took priority, starting with Busan. The 100-guide list also includes the next 20 guides already in translation and the remaining highest-priority guides published from October 2026 onward. Entries with `scope: destination` record the destination pages where they were linked. Expand the English guide directory to see further articles outside this cohort.

## Preview and review

`npm run localization:status` reports draft and approval counts per language. Translation files live at `content/localized/<locale>/<slug>.md`. Start each as `status: draft`, with a translated `title`, `excerpt`, and complete Markdown body. Preserve source URLs, map targets, and photo IDs. Verify names, addresses, prices, dates, operating rules, and official references against the English guide before approving.

Build and serve drafts locally in PowerShell. The preview export marks locale pages `noindex` and the preview server listens on localhost.

```powershell
$env:KE_LOCALIZATION_PREVIEW = '1'
npm.cmd run build
npm.cmd run start
```

The static preview serves local search, calculators, and browser-stored itineraries. Account sign-in, account storage, and public itinerary sharing use the separate Community Worker. Verify those flows in an environment where both the static pages and the updated Worker are available. Worker-hosted account and public snapshot screens use English.

After review, copy the two lines printed by `npm run --silent localization:status -- --digest <slug> <locale>` into the translated frontmatter and change `status` to `approved`. If either text changes, the locale's previously published address offers the English source while awaiting a new review. The outdated address drops out of the site's hreflang links and sitemap.

## Publish

Run `npm run localization:status -- --first-release`, then enable `published` in `data/localization/release.json`. With `initialRollout` set, every public build requires current approval for all 91 translations of the home-page guides. Only disable `initialRollout` after verifying the first cohort on production. Later builds retain previously published addresses if a reviewed source or translation becomes stale.

Clear `KE_LOCALIZATION_PREVIEW` and run a fresh build before uploading any export. The build validates the canonical, language tags, reciprocal alternate links, indexing, and sitemap for the rendered pages.
