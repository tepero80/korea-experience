# Social publishing

Use the owner’s new, verified Korea Experience accounts on Buffer Free. Keep the API key, account IDs, delivery records and generated JPEGs on one private operations machine. The local command runs once per invocation. A successful preview confirms only the local copy and card. A successful scheduling response confirms only a Buffer queue entry. The description includes the card title, printed travel tip and photograph description. Check the tip in the image description when it adds instructions missing from the post text.

Before sending a new campaign, the publisher records the expected JPEG digest and description with the private slot. It checks the returned image against that record after scheduling and on reconciliation. The provider can allocate different IDs to the uploaded file and the attachments on the three networks. An absent, changed or unreadable image leaves the slot unverified and reserved. Inspect the existing post before making any correction. Earlier ledger entries without image evidence retain their original scope. Verify media separately before adding evidence for an approved edit. Never put a signed media URL in the ledger or a public report.

## Prepare the queue

Only the entries in [the social queue](../../data/social-queue.json) are candidates. An absent or empty queue selects nothing. The publisher never sweeps the article archive. Keep a single active entry per guide, campaign key and Korean calendar day. Add each approved campaign key and guide slug to [the attribution history](../../data/social-history.json). Keep the mapping when the queue changes so historical reports retain that traffic. An expired edition no longer owns the guide header. To reuse a scheduled time, resolve the existing reservation in both Buffer and the delivery ledger first.

| Field | Editorial decision |
| --- | --- |
| `slug` | Existing, indexable, reviewed English guide with evidence and share facts |
| `contentId` | Stable public campaign key of 1–64 lowercase letters, digits or hyphens, matching the guide header’s `data-campaign-id` |
| `version` | Positive integer. Increment only for a deliberately approved new edition. The private ledger uses the guide’s stable inventory ID, channel and version. |
| `day`, `expires` | Calendar dates in Korea, formatted as `YYYY-MM-DD`. The inclusive expiry must cover the following morning. For seasonal material use the last valid date. Give evergreen material a review deadline. |
| `title` | Optional short card and Pin title. Defaults to the article title. |
| `tip` | Optional verified action for the person reading the card, up to 95 characters. Inspect the preview before scheduling. |
| `heroMediaId` | Current registered article hero. Changing the hero requires a new review. |
| `photoMediaId` | Optional registered photograph in this guide’s gallery or a `GuidePhoto` in its body. Otherwise the card uses the hero. |
| `pinterest`, `instagram`, `threads` | Three distinct English captions. Check the facts against the current guide and its primary sources. Leave out URLs and photo credits. |
| `approved`, `rightsApproved` | Set both to `true` only after reviewing copy, timing and the selected photograph’s rights for standalone social use. |

Review [photo provenance](EDITORIAL_PHOTOGRAPHY.md), attribution, adaptation, depicted people, buildings and artwork. A license for article use alone is insufficient. If the photo has additional restrictions, choose an eligible in-article photo or hold the entry. Check the caption for current conditions and archive dates. The postcard prints the author, capture year when known, license, required source label, adaptation notice and image credit URL. Pinterest and Instagram also carry those credits in the caption. Share-alike terms follow the adaptation.

Run `npm run social -- preview` from the project root with Node 24. This is also the default command. It needs no credentials or network access. Check the three output texts, destination URLs and the private 1080 × 1350 JPEG at `.private/social/<contentId>-v<version>.jpg` before release. Inspect the subject, crop, credit and legibility. A local font warning warrants checking the rendered letters. The card stays outside the static export.

| Channel | Korea time | Delivery |
| --- | --- | --- |
| Pinterest | 13:00 | Pin with the approved board, title, card, alternative text and tracked destination |
| Instagram Professional | 20:00 | Automatic feed post with the same image, alternative text and URL in the caption. A caption URL may be plain text. |
| Threads | 08:00 next day | Same postcard and alternative text, with the tracked URL in the approved text and no separate [link attachment](https://developers.buffer.com/types/ThreadsPostMetadataInput.html) |

Each URL points to the guide under `https://koreaexperience.com/blog/`, with the lowercase channel as `utm_source`, `utm_medium=social`, `utm_campaign=ke90` and the public key as `utm_content`. Confirm attribution separately in consented analytics. A share action or scheduled post provides no evidence of visits.

## Connect the approved accounts

Use `https://koreaexperience.com/instagram` as the Instagram profile link. It lists in-date, reviewed cards and their tracked English guides. The listing is a link directory, not proof of a social publication. Connect Threads with the same brand's Instagram login, and select a public Korea travel board on Pinterest.

After connecting, run `npm run social -- accounts` with the local API key. This read-only lookup saves channel candidates to `.private/social/candidates.json`. It never activates them. Select only the owner-confirmed organization and public accounts for the allowlist below. The API explorer is an alternative for inspecting IDs.

1. Use a dedicated [Buffer Free organization](https://support.buffer.com/en-us/articles/buffer-pricing-and-features-6pJrOPuzIt) with no purchases, trials, upgrades or prepaid credits. The free queue holds [ten scheduled posts per channel](https://support.buffer.com/articles/how-many-posts-can-i-schedule-in-advance-Kmy2IEecqm). Confirm each profile and the Pinterest board belong to the publication.
2. Keep the personal [Buffer API key](https://developers.buffer.com/guides/authentication.html) in the local environment as `BUFFER_ACCESS_TOKEN`. Use `account:read`, `posts:read`, `posts:write` and `assets:write`. Keep it out of Git, public variables, command arguments, screenshots and shared logs. API keys can reach more than one organization.
3. Look up the organization and channel identifiers in Buffer’s private API explorer. Read `account { organizations { id name } }`, then [the channels](https://developers.buffer.com/types/Channel.html) for that organization. Match each profile against its real network URL. Use the Buffer channel `id`, its network `serviceId` and [the Pinterest board’s serviceId](https://developers.buffer.com/types/PinterestPostMetadataInput.html). Store only approved accounts in the ignored file `.private/social/accounts.json`. Omit an unconnected channel’s entire key.

```json
{
  "organizationId": "<Buffer organization ID>",
  "pinterest": { "id": "<channel ID>", "serviceId": "<network ID>", "boardServiceId": "<board service ID>" },
  "instagram": { "id": "<channel ID>", "serviceId": "<network ID>" },
  "threads": { "id": "<channel ID>", "serviceId": "<network ID>" }
}
```

The publisher checks account mappings, permissions, paused or locked queues, connection state, the Pinterest board and professional Instagram eligibility. Set Instagram to automatic publishing in Buffer. Personal profiles and reminder defaults are held. [Buffer’s automatic scheduling rules](https://developers.buffer.com/guides/posts-and-scheduling.html) apply. Eligible channels may proceed independently. Missing accounts never trigger a notification or manual fallback.

## Verify the release and run

On the owner's Mac, use the verified local Keychain launcher when it is installed. Read the private operator notes in `.private/social/운영방법.md` first. Run `node .private/social/buffer-run.mjs daily` in place of `npm run growth:daily` and `node .private/social/buffer-run.mjs after-release` in place of `npm run growth:after-release`. Both check the queue without scheduling. Only the explicit `KE_SOCIAL_PUBLISH=1 node .private/social/buffer-run.mjs publish` command schedules posts through this launcher. Reconcile afterwards, then run `npm run growth:today` to refresh the private summary. If the launcher is unavailable, the credential-free checks still run through npm.

After verifying the exact Cloudflare Pages production commit and public routes, include the following fields in the existing ignored `.private/reports/release-latest.json`. Preserve the rest of the release evidence. Record one successful check for each candidate, using real observed values.

```json
{
  "commit": "<full 40-character Git HEAD>",
  "branch": "main",
  "domain": "https://koreaexperience.com",
  "deployment": { "provider": "Cloudflare Pages", "environment": "production", "status": "success", "host": "<production deployment host>" },
  "checks": [{ "route": "/blog/<slug>", "status": 200, "ok": true, "canonical": true }]
}
```

Keep the published checkout clean. The command rechecks the live production build, public English HTML, self-canonical URL, title, campaign marker, article body, hero and selected image bytes. It sends the approved JPEG directly to [Buffer’s upload service](https://developers.buffer.com/guides/hosting-media.html) and uses the same ready image ID across eligible channels in that run. An expired entry is ignored. A missed slot is never sent immediately or automatically moved. Rendering a new card does not update an existing reservation.

- Run `npm run social -- reconcile` to read Buffer history and update the private ledger. This issues no remote mutations and works after a manifest entry expires or leaves the queue.
- Run `KE_SOCIAL_PUBLISH=1 npm run social -- publish` only for the authorized operation. Keep the switch out of persistent shell defaults. The command reconciles first and schedules eligible future slots. It can change the remote queue even if another channel later fails.
- Inspect the returned statuses and the exit code. A nonzero exit can reflect a held channel or unavailable evidence. Verify successful delivery separately after the due time. A matching ID reserves the post. Edited copy, a different URL, a changed schedule or an absent or premature Buffer `sentAt` field requires review and cannot earn delivery credit.

## Recovery

Back up `.private/social/state.json` privately. Use one operations machine and one writer. A lock at `.private/social/delivery.lock` includes the process ID. If a crash leaves it behind, confirm that the writer has exited before clearing that lock. Keep the ledger intact and reconcile first.

| Status | Action |
| --- | --- |
| `scheduled`, `sending` | Follow the existing post after its due time. Check any overdue item in Buffer. |
| `published` | Buffer reported an automatic send and a public post URL returned matching canonical or Open Graph metadata. The ledger retains the checked URL and timestamp. |
| `unverified` | Buffer reported a send, but the public URL is missing, blocked, redirected or inconclusive. Check the network directly. Do not resubmit. |
| `unknown` | A write may have reached Buffer, or the remote evidence is missing or ambiguous. The ledger records this state before every create request. Reconcile by post ID or by the channel, exact time and copy or tracked URL. Unresolved attempts reserve a queue slot and cannot be automatically retried. |
| `rejected` | An upload failed or Buffer explicitly refused scheduling. Correct the cause. A later publish invocation may try again after reading the remote queue, up to three retries beyond the first attempt. Observe [rate limits and Retry-After](https://developers.buffer.com/guides/api-limits.html). |
| `failed`, `held`, `missed` | Inspect the account, permissions, free capacity, timing or existing Buffer post. Never use a new version or clear the ledger to bypass uncertain delivery. |

If a scheduled fact changes or rights are withdrawn, pause the publisher and review the queued item directly in Buffer. Removing the local manifest entry does not cancel a remote schedule. The CLI has no cancellation, account creation, billing or plan-change operation.

After a profile rename, compare the live profile, Buffer channel and selected board before posting. A reconnect can remove reservations and change the channel ID. Back up both the delivery ledger and the remote queue first. If reconnection is authorized, reconcile unaffected channels by post ID and verify which entries are actually absent. Restore only confirmed missing future slots with their original copy, destination, rights and time. Keep both sets of receipts private.
