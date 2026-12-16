# Guide sponsorships

[The English media kit](<../../app/(english)/advertise/page.tsx>) lives at `/advertise`. The print button uses the browser’s print dialog. Check the PDF before distributing it and keep the contact address and return URL visible. The example is original text with no real sponsor or external link. The linked guides illustrate the setting. They do not indicate purchased space.

## Decide whether to offer a placement

1. Identify the travel decision, the specific step the advertiser can help with and a public page where the traveler can take that step. Check coverage, eligibility, material restrictions and the source for each claim. Reject a pitch that depends on unsupported advice or a misleading comparison.
2. Choose a category, a group of related guides or a limited regional or seasonal run. List each proposed canonical English guide URL and its dates. Check current publication, editorial review, indexability and a displayed reading time of at least four minutes. Recheck before launch. No format confers ownership of a category or approval rights over a guide.
3. Exclude sensitive subjects including health, safety, emergencies, visas and legal advice. Keep key answers, costs, maps, tools, account pages, saved plans and community discussions free of sponsorship. Never target people using member data, searches or private plans.
4. Prepare a clearly labeled text proof with the sponsor name, a headline, a short description and one direct link. Confirm the advertiser has rights to the copy. Check the landing page independently of any live ad. Decline tracking scripts, pixels and disguised redirects. Follow the [editorial standards](<../../app/(english)/editorial-policy/page.tsx>).

## Obtain approval and schedule

- Keep inquiries, contact records, offers, approvals and agreements private. Obtain explicit permission before outreach. An inquiry, a draft or a price discussion does not reserve a placement.
- Agree in writing on the exact guide list, campaign dates, creative, landing page, fee, payment terms, changes, cancellation and evidence of delivery. The advertiser may review its message. Editors retain control of recommendations, rankings, sources, corrections and removal. Never promise impressions, clicks, bookings, rankings or a favorable review.
- Once authorized for public release, enter the approved `name`, `headline`, `description`, `cta`, direct HTTPS `href`, exact `slugs` and inclusive `start` and `end` dates in `YYYY-MM-DD` (Korea time) under `sponsors` in [the schedule](../../data/ad-schedule.json). Keep all terms and private notes out of it. Scheduled copy and destinations can be visible in source before display begins. Never stage embargoed information there.
- [The placement rules](../../lib/placements.ts) allow one campaign per guide in a schedule. Check trial and control lists as well as other sponsors. Verify subject sensitivity manually. Remove a concluded entry before scheduling the next one on the same page.

## Verify delivery

- Confirm the visible **Sponsored by** disclosure and the sponsor’s name. The paid link must include `sponsored` among its relationship tokens. Use the single position after **Continue planning** in place of the regular article ad. Do not stack units.
- Run the full build and check the media kit at 320, 390, 768 and 1440 pixels. [Ad display](../../components/site/AdSlot.tsx) requires JavaScript on the production origin. Ordinary previews should stay ad-free. Check active and out-of-period behavior against isolated fixtures with external traffic blocked. Inspect keyboard access, wrapping, disclosure, link destination, contrast and layout. Follow the [release procedure](MAINTENANCE.md) and verify the deployed commit and named URLs before declaring delivery. Never click live advertising.
- Capture dated evidence of the placement on each agreed URL, keeping unrelated account details and other advertisers out of the frame. Record any interruptions. Pause misleading or expired copy, remove the placement at the end of its term and verify that it is absent. Confirm the normal article behavior is restored. Resolve any missed dates against the agreement.

## Keep a private record

Drafts and the prospect and outreach records belong under the ignored `.private/partnerships/` directory. They are separate from the site and from [measurement inputs](MEASUREMENT.md). Keep delivery evidence and negotiated terms out of Git, screenshots used for general QA, public assets and build inputs.

The closeout should identify the actual guide URLs, dates observed, dated screenshots and any gaps. A screenshot proves an observation at a particular time. It cannot establish exposure, reach or continuous delivery. Share only authorized aggregate results with a named source, period and limitations. Leave unavailable measurements unknown.

Only confirmed earned direct advertising belongs in the private measurement record. Consolidate repeated placements for the same advertiser using its private opaque identifier. Keep proposals, reservations, advance payments for undelivered work and AdSense estimates separate.
