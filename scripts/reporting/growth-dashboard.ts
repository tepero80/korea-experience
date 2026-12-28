import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import type { debutSources } from '../../lib/debut-campaign';
import {plannedMultiplier} from './sprint-plan';
import { summarizeGrowth90 } from './growth-90';

const folder = '.private/reports';
type Dashboard = ReturnType<typeof summarizeGrowth90>;
const number = (n?: number | null) =>
  n == null ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: 2 });
const percent = (n: number | null) => (n == null ? '—' : number(n) + '%');
const dates = (window?: { startDate?: string | null; endDate?: string | null } | null) =>
  window?.startDate && window.endDate ? window.startDate + ' to ' + window.endDate : 'unverified';
const debutEntries: Record<string, string> = {
  instagram: 'Instagram directory handoff',
  pinterest: 'Pinterest pin',
  threads: 'Threads post',
  youtube: 'YouTube profile',
  tiktok: 'TikTok profile',
  friend: 'Friend invite link',
  direct: 'Short code /debut',
} satisfies Record<keyof typeof debutSources, string>;

function markdown(report: Dashboard) {
  const { day, audience, final, pageViews, adsense, direct, combinedKrw, fx, operations, manual } =
    report;
  const delivery = adsense.delivery;
  const row = (
    name: string,
    score: Pick<Dashboard['audience'], 'actual' | 'goal' | 'gap' | 'status'>,
  ) =>
    [name, number(score.actual), number(score.goal), number(score.gap), score.status].join(' | ');
  const search = (
    value: Dashboard['manual']['gsc'] | Dashboard['acquisition']['current']['search'],
  ) =>
    value
      ? `${number(value.clicks)} clicks, ${number(value.impressions)} impressions, ${percent(value.ctrPercent)} CTR, average position ${number(value.position)}`
      : 'unverified';
  const channels = (rows: Dashboard['acquisition']['current']['channels']) =>
    rows
      ?.map((r) => `${r.channel} ${number(r.sessions)} / ${number(r.engagedSessions)}`)
      .join(' · ') || 'unverified';
  const segments = (rows: Dashboard['acquisition']['current']['byPlatform']) =>
    rows
      ?.slice(0, 10)
      .map((r) => r.key + ' ' + number(r.pageViews) + ' / $' + number(r.rpmUsd))
      .join(' · ') || 'unverified';
  const datedCount = (day: { date: string; actual: number | null } | null) =>
    day ? day.date + ' · ' + number(day.actual) : '—';
  const lines = [
    '# Korea Experience · private growth report',
    '',
    `Day ${day} of ${report.totalDays} · ${report.periodStart} to ${report.periodEnd} KST · Campaign **${report.status}**`,
    `Generated ${report.at} · API snapshot ${report.metricsAt ?? 'unavailable'}`,
    '',
    `GA4 totalUsers · ${audience.hostname} · ${audience.timeZone} · ${audience.source}. Any one settled campaign day with at least ${number(audience.goal)} distinct users qualifies. Consent and measurement coverage limit this estimate. A dash means unverified or unavailable.`,
    '',
    `- First confirmed qualifying date · ${datedCount(audience.firstReached)}`,
    audience.firstObservedReach && !audience.firstReached &&
      `- Earliest observed crossing · ${datedCount(audience.firstObservedReach)}. An earlier date is missing.`,
    `- Peak observed · ${datedCount(audience.peak)} · gap to goal ${number(audience.peakGap)} · missing settled dates ${audience.missingDates.length}.`,
    `- Dates settle at D−4 KST. The last campaign date settles on ${report.finalSettlementDate}.`,
    audience.prelaunchBaseline &&
      `- Before the campaign · ${datedCount(audience.prelaunchBaseline)}. The first campaign date is still pending.`,
    `- Provisional daily counts, excluded from scoring · ${audience.provisional.map(datedCount).join(' / ') || 'no pending campaign dates'}`,
    '',
    'Metric | Eligible result | Target | Gap | Status',
    '---|---:|---:|---:|---',
    row('GA4 daily visitors · ' + (audience.prelaunchBaseline ? 'pending' : audience.daily.date + ' KST'), audience.daily),
    row('Seven-day mean · ' + dates(audience.sustained) + ' KST · context only', audience.sustained),
    '',
    `- The plan runs over ${report.totalDays - 1} daily intervals from a starting target of ${number(report.checkpoints[0].goal)} · ${number(plannedMultiplier)}× daily. This is a planning assumption.`,
    audience.dailyMultiplierNeeded !== null &&
      `- Required daily pace from ${audience.daily.date} through ${report.periodEnd} · ${number(audience.dailyMultiplierNeeded)}× per day (${percent((audience.dailyMultiplierNeeded - 1) * 100)} growth).`,
    `- Final day · ${final.daily.date} KST · ${number(final.daily.actual)} **${final.daily.status}**. Final mean · ${dates(final.sustained)} KST · ${number(final.sustained.actual)} **${final.sustained.status}**.`,
    `- Current week · ${audience.observedDays}/7 dates. Previous daily mean · ${dates(audience.previousWeek)} · ${number(audience.previousWeek.average)} (${audience.previousWeek.observedDays}/7 dates). Weekly change · ${percent(audience.changePercent)}.`,
    audience.previousWeek.startDate < report.periodStart &&
      '- Weekly comparisons include dates before the campaign.',
    '',
    '## Daily visitor checkpoints',
    '',
    'Day | Date KST | Daily visitors | Target | Gap | Status | Review | Recommendation',
    '---:|---|---:|---:|---:|---|---|---',
    ...report.checkpoints.map((c, index) =>
      [c.day, c.date, number(c.actual), number(c.goal), number(c.gap), c.status,
        report.reviews[index].status, report.reviews[index].recommendation].join(' | '),
    ),
    '',
    '## /play challenges',
    '',
    'Tagged sessions show which link visitors used. Consented events count actions. A share or copy cannot confirm a public post, another visitor or a completed invitation.',
    '',
    ...Object.entries(report.acquisition).flatMap(([key, period]) => [
      `- ${key} · ${dates(period.window)} KST · sessions / engaged sessions`,
      ...(period.playArrivals?.map((r) =>
        `  - ${r.source} / ${r.medium} / ${r.content} · ${number(r.sessions)} / ${number(r.engaged)}`,
      ) ?? ['  - Tagged arrivals unverified']),
      `- ${key} · Consented events across /play · ` +
        (period.playEvents
          ? Object.entries(period.playEvents)
              .map(([name, count]) => name.replace(/^play_/, '').replaceAll('_', ' ') + ' ' + number(count))
              .join(' · ')
          : 'unverified'),
    ]),
    '',
    report.warnings.length ? '## Evidence gaps and delivery checks' : null,
    '',
    ...report.warnings.map((warning) => '- ' + warning),
    '',
    '## Page views and ad delivery diagnostics',
    '',
    `- GA4 mean daily page views · ${dates(pageViews)} KST · ${number(pageViews.average)} (${pageViews.observedDays}/7 dates, ${pageViews.source}). Latest · ${pageViews.endDate} · ${number(pageViews.latest)}. Previous mean · ${number(pageViews.previousWeek.average)}. Weekly change · ${percent(pageViews.changePercent)}.`,
    `- AdSense domain · ${dates(adsense)} PT · ${adsense.source} · estimated USD ${number(adsense.estimatedUsd)} · KRW ${number(adsense.estimatedKrw.actual)} · ${number(adsense.pageViews.actual)} views · page RPM in KRW ${number(adsense.pageRpmKrw.actual)}.`,
    `- Direct ads · ${number(direct.advertisers.actual)} advertisers · earned KRW ${number(direct.earnedKrw.actual)} · confirmed ${direct.observedAt ?? '—'}. Combined with estimates · KRW ${number(combinedKrw.actual)}.`,
    `- FX · ${fx ? number(fx.krwPerUsd) + ' KRW/USD on ' + fx.date + ' (' + fx.source.replace(/[\r\n<>\[\]]/g, ' ') + ')' : 'unverified'}`,
    delivery &&
      `- Ad delivery · ${delivery.source} · ${number(delivery.requests)} requests, ${number(delivery.matched)} matched, ${number(delivery.impressions)} impressions, coverage ${percent(delivery.coveragePercent)}, Active View ${percent(delivery.activeViewPercent)}`,
    '',
    '## Anonymous traffic · Cloudflare',
    '',
    report.cloudflare?.ranges.some((row) => row.browser || row.server)
      ? 'Captured ' +
        report.cloudflare.at +
        ' · ' +
        report.cloudflare.hostname +
        ' · Korean dates. Today and yesterday are provisional.'
      : 'Cloudflare aggregation unavailable. Check the local Wrangler session.',
    '',
    'Browser visits count entries, not people. Web Analytics requires a browser beacon. Server requests count successful HTML GETs even without JavaScript. These can include repeat loads, prefetches and unidentified bots, and can miss in-app navigation. Do not add or subtract these measures. A sampling interval above 1 indicates an estimate. A dash means unverified or outside retention.',
    '',
    'Window | Dates | Browser visits | Browser page views | Server HTML requests | Mean sample interval (browser / server)',
    '---|---|---:|---:|---:|---:',
    ...(report.cloudflare?.ranges ?? []).map((r) =>
      [
        r.key,
        dates(r),
        number(r.browser?.visits),
        number(r.browser?.count),
        number(r.server?.count),
        [r.browser, r.server]
          .map((p) =>
            p && p.sampleInterval > 1 && p.sampleInterval < 1.01 ? '>1' : number(p?.sampleInterval),
          )
          .join(' / '),
      ].join(' | '),
    ),
    '',
    '## Search and acquisition',
    '',
    'GSC final Web totals and AdSense use Pacific dates. GA4 counts active users across each 28-day window in Korea. Session groups show sessions / engaged sessions. Ad segments show page views / estimated USD page RPM, ordered by views. Privacy and consent affect coverage.',
    '',
    ...Object.entries(report.acquisition).flatMap(([key, period]) =>
      period.window
        ? [
            `- ${key} · ${dates(period.window)} · GSC ${search(period.search)}`,
            '- ' +
              key +
              ' · GA4 active users ' +
              number(period.audience?.activeUsers) +
              ' · page views ' +
              number(period.audience?.pageViews),
            '- ' + key + ' · GA4 ' + channels(period.channels),
            '- ' +
              key +
              ' · Most viewed English guides · ' +
              (period.popular
                ?.map(
                  (row) =>
                    '[' +
                    row.slug +
                    '](https://koreaexperience.com/blog/' +
                    row.slug +
                    ') ' +
                    number(row.views),
                )
                .join(' · ') || 'unverified'),
            '- ' + key + ' · AdSense by platform · ' + segments(period.byPlatform),
            '- ' + key + ' · AdSense by country · ' + segments(period.byCountry),
            ...(period.toolArrivals?.map(({ source, content, sessions, engaged }) => {
              const entry =
                source === 'instagram'
                  ? 'Instagram directory handoff'
                  : source === 'clock'
                    ? 'short address / QR'
                    : source;
              return `- ${key} · calculator · ${entry} / ${content} · ${number(sessions)} sessions / ${number(engaged)} engaged`;
            }) ?? [`- ${key} · Calculator campaign arrivals unverified`]),
            ...(period.socialRows?.length
              ? period.socialRows.map(
                  (r: { source: string; content: string; sessions: number; engaged: number }) =>
                    `- ${key} · ${r.source} / ${r.content} · ${number(r.sessions)} sessions / ${number(r.engaged)} engaged`,
                )
              : [`- ${key} · Campaign attribution unverified`]),
          ]
        : [],
    ),
    '',
    '## K-pop debut quiz',
    '',
    'Tagged landing sessions identify the link used. An Instagram directory handoff cannot confirm an Instagram click. Copies, card downloads and native share handoffs count actions and cannot establish publication, visits or distinct users.',
    '',
    ...Object.entries(report.acquisition).flatMap(([key, period]) => [
      `- ${key} · ${dates(period.window)} KST · Tagged landing sessions / engaged sessions · ` +
        (period.debutArrivals
          ?.map((r) => `${debutEntries[r.source]} ${number(r.sessions)} / ${number(r.engaged)}`)
          .join(' · ') || 'unverified'),
      `- ${key} · Consented event counts · ` +
        (period.debutEvents
          ? Object.entries(period.debutEvents)
              .map(([name, count]) => name.replace(/^debut_/, '').replaceAll('_', ' ') + ' ' + number(count))
              .join(' · ')
          : 'unverified'),
    ]),
    '',
    '## Dated browser observations',
    '',
    manual.ga4.observedAt
      ? `- GA4 · ${dates(manual.ga4)} KST · mean daily page views ${number(manual.ga4.average)} (${manual.ga4.status}) · mean daily active users ${number(manual.ga4.activeUsersAverage)} · captured ${manual.ga4.observedAt}`
      : '- GA4 · ' + manual.ga4.status,
    manual.adsense.observedAt
      ? `- AdSense · ${manual.adsense.status} · ${dates(manual.adsense)} PT · USD ${number(manual.adsense.estimatedUsd)}, ${number(manual.adsense.pageViews)} page views, ${number(manual.adsense.impressions)} impressions, Active View ${percent(manual.adsense.activeViewPercent)} · captured ${manual.adsense.observedAt}`
      : '- AdSense · ' + manual.adsense.status,
    manual.gsc &&
      `- GSC Web · ${dates(manual.gsc)} PT · ${search(manual.gsc)} · captured ${manual.gsc.observedAt}`,
    manual.channels &&
      `- GA4 channels · ${dates(manual.channels)} KST · ${channels(manual.channels.rows)} · captured ${manual.channels.observedAt}`,
    '',
    '## Publishing and distribution',
    '',
    operations
      ? `As of ${operations.at} · ${number(operations.newGuides)} new guides, ${number(operations.improvedGuides)} improved. Submitted URLs ${number(operations.submittedUrls)}. Indexed among submissions ${number(operations.indexedSubmittedUrls)} as of ${operations.indexingAsOf ?? 'unverified'}.`
      : 'Operations ledger unverified.',
    operations &&
      `Social ledger · ${number(operations.socialScheduled)} scheduled for later · ${number(operations.socialPosts)} verified public posts · ${number(operations.socialAwaitingVerification)} due without public confirmation.`,
    operations &&
      operations.updatedThisWeek !== null &&
      'Since Monday, including any prelaunch work · ' +
        number(operations.updatedThisWeek) +
        ' updates · ' +
        number(operations.updatesRemainingThisWeek) +
        ' still available this week.',
    operations && operations.submittedUrls && operations.indexedSubmittedUrls !== null
      ? 'Submitted URLs indexed · ' +
        percent((operations.indexedSubmittedUrls * 100) / operations.submittedUrls) +
        '.'
      : null,
    '',
    'The 28-day comparisons remain separate from the daily campaign result. Cloudflare visits cannot establish the GA4 goal.',
    '',
  ];
  return lines.filter((line) => typeof line === 'string').join('\n');
}

export function writeGrowthDashboard(now: Date, latest?: Parameters<typeof summarizeGrowth90>[1]) {
  const warnings: string[] = [];
  function read(name: string) {
    const file = folder + '/' + name + '.json';
    if (!fs.existsSync(file)) return undefined;
    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error();
      return data;
    } catch {
      warnings.push(name + ' is invalid or unreadable.');
      return undefined;
    }
  }
  const report = summarizeGrowth90(
    now,
    latest ?? read('metrics-latest') ?? {},
    read('growth-observations'),
    read('growth-operations-latest'),
  );
  report.warnings.push(...warnings);
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  fs.writeFileSync(folder + '/growth-90-latest.json', JSON.stringify(report, null, 2), {
    mode: 0o600,
  });
  fs.writeFileSync(folder + '/growth-90-latest.md', markdown(report), { mode: 0o600 });
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    writeGrowthDashboard(new Date());
    console.log('Private report saved to .private/reports/growth-90-latest.md and .json.');
  } catch {
    console.error('Could not create the private growth dashboard. Check the local report files.');
    process.exitCode = 1;
  }
}
