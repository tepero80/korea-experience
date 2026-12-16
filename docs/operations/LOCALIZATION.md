# Localization releases

English retains its existing URLs. Korean, Japanese, Simplified and Traditional Chinese, Vietnamese, Indonesian, and Thai use the `/ko`, `/ja`, `/zh-hans`, `/zh-hant`, `/vi`, `/id`, and `/th` prefixes.

## Reader navigation

All eight editions use one header. Trip planning opens the planning topic. Destinations lists the same 24 places, including the 12 with a translated city page. Guides covers the whole library, grouped by topic and reading language. Tools has seven practical planners and a separate archive of English quizzes. The language selector stays in the header on phones and larger screens.

The English article remains the source. The 100 selected guides in `data/localization/cohort.json` have separate approval checks in each language. Search combines English keywords with the approved local titles and summaries by slug. Editorial checks compare the current source and translation with both recorded digests.

A language change stays on the article, destination, directory, page number or tool. When there is no current translation, an English URL such as `/blog/dadaepo-beach-from-busan-metro?lang=ko` retains Korean controls and identifies the English body. JavaScript reads the interface preference from the URL. The underlying document keeps its English language tag and canonical URL. Only genuine published equivalents enter alternate links and sitemaps. A tool can retain validated public choices. Private notes, booking codes, tokens and raw queries do not belong in a language link.

Saved guides share IDs across languages. The account section opens at `/saved#account` or the matching edition. These personal lists stay out of the sitemap. A guest save belongs to that browser, even after a later login. An account-only entry is shown without copying it into browser storage on a visit. Only an explicit save, removal or undo changes the list. Community discovery is hidden. Existing conversation addresses and guide links ending in `#discussion` remain available.

Account controls at `/community/account` use a single optional `lang` value. Check the initial page, sign-in retry, edited profile fields, private notes, confirmation controls and sign-out across all editions. Verify the original typed confirmation and stored values with disposable fixtures. Keep private text, plan references and authentication data out of language links. Before removing an English-only notice in Pages, verify the matching Worker on staging and production under the [account deployment procedure](SETUP.md).

Use `npm --prefix workers/community run test:account` with local Chromium for simulated member, language and callback flows. It never contacts a provider. The account client keeps the `X-Account-Session` comparison tag from `/api/me` only in the current document. A different login invalidates the old forms. An open page from before the change must be reloaded before deleting the account. The existing login, age and confirmation rules still apply.

## Preview and review

`npm run localization:status` reports draft and approval counts per language. Translation files live at `content/localized/<locale>/<slug>.md`. Start each as `status: draft`, with a translated `title`, `excerpt`, and complete Markdown body. Preserve source URLs, map targets, and photo IDs. Verify names, addresses, prices, dates, operating rules, and official references against the English guide before approving.

On macOS run `KE_LOCALIZATION_PREVIEW=1 npm run build` followed by `npm run start`. On Windows use the PowerShell commands below. The preview export marks locale pages `noindex` and the preview server listens on localhost.

```powershell
$env:KE_LOCALIZATION_PREVIEW = '1'
npm.cmd run build
npm.cmd run start
```

The static preview serves local search, calculators, and browser-stored itineraries. Account sign-in, account storage, and public itinerary sharing use the separate Community Worker. Verify those flows in an environment where both the static pages and the updated Worker are available. Use the selected edition for sign-in and account management. A published sharing snapshot and the older forum still use English. An email or Google request uses the language selected at submission. Switching the interface updates the next attempt. A validated return to a guide or itinerary remains fixed. Preview builds leave the seven public search overlays empty and disable sharing of translated guide drafts.

After review, copy the two lines printed by `npm run --silent localization:status -- --digest <slug> <locale>` into the translated frontmatter and change `status` to `approved`. If either text changes, the locale's previously published address offers the English source while awaiting a new review. The outdated address drops out of the site's hreflang links and sitemap.

## Publish

Run `npm run localization:status -- --first-release`, then enable `published` in `data/localization/release.json`. With `initialRollout` set, every public build requires current approval for all 91 translations of the home-page guides. Only disable `initialRollout` after verifying the first cohort on production. Later builds retain previously published addresses if a reviewed source or translation becomes stale.

Clear `KE_LOCALIZATION_PREVIEW` and run a fresh build before uploading any export. The build validates canonical URLs, language tags, reciprocal alternate links, indexing, sitemap membership, search overlays and the desktop and mobile menu targets. Commit only the production catalog files. Verify the selected language on an English-only story, a translated guide, a saved entry and a recalculated tool result after deployment.
