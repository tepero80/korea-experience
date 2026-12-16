import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { summarizeGrowth90 } from './growth-90';

const folder = '.private/reports';
type Dashboard = ReturnType<typeof summarizeGrowth90>;
const number = (n?: number | null) =>
  n == null ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: 2 });
const percent = (n: number | null) => (n == null ? '—' : number(n) + '%');
const dates = (window?: { startDate?: string | null; endDate?: string | null } | null) =>
  window?.startDate && window.endDate ? window.startDate + ' to ' + window.endDate : 'unverified';

function markdown(report: Dashboard) {
  const { day, audience, adsense, direct, combinedKrw, fx, operations, manual } = report;
  const delivery = adsense.delivery;
  const row = (name: string, score: Dashboard['combinedKrw']) =>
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
  const lines = [
    '# Korea Experience · private growth report',
    '',
    `Day ${day} of 90 · ${report.periodStart} to ${report.periodEnd} · **${report.status}**`,
    `Generated ${report.at} · API snapshot ${report.metricsAt ?? 'unavailable'}`,
    '',
    'Final windows run from 2027-03-10 to 2027-03-16 in Korea and 2027-02-15 to 2027-03-16 in Pacific time. Earlier windows show progress only. A dash means unverified.',
    '',
    'Metric | Eligible result | Target | Gap | Status',
    '---|---:|---:|---:|---',
    row('GA4 mean daily active users', audience),
    row('AdSense estimated KRW', adsense.estimatedKrw),
    row('AdSense page views', adsense.pageViews),
    row('Page RPM in KRW', adsense.pageRpmKrw),
    row('Direct ads earned KRW', direct.earnedKrw),
    row('Confirmed advertisers', direct.advertisers),
    row('Combined KRW including estimates', combinedKrw),
    '',
    `- GA4 apex host · ${dates(audience)} KST · ${audience.source} · ${audience.observedDays}/7 dates. Consent and measurement limit audience estimates.`,
    `- AdSense domain · ${dates(adsense)} PT · ${adsense.source} · estimated USD ${number(adsense.estimatedUsd)}. Direct ads for these dates confirmed ${direct.observedAt ?? '—'}.`,
    `- FX · ${fx ? number(fx.krwPerUsd) + ' KRW/USD on ' + fx.date + ' (' + fx.source.replace(/[\r\n<>\[\]]/g, ' ') + ')' : 'unverified'}`,
    delivery &&
      `- Ad delivery · ${delivery.source} · ${number(delivery.requests)} requests, ${number(delivery.matched)} matched, ${number(delivery.impressions)} impressions, coverage ${percent(delivery.coveragePercent)}, Active View ${percent(delivery.activeViewPercent)}`,
    '',
    report.warnings.length ? '## Evidence gaps and delivery checks' : null,
    '',
    ...report.warnings.map((warning) => '- ' + warning),
    '',
    '## Search and acquisition',
    '',
    'GSC final Web totals use Pacific dates. GA4 session groups show sessions / engaged sessions in Korea. Privacy and consent affect coverage.',
    '',
    ...Object.entries(report.acquisition).flatMap(([key, period]) =>
      period.window
        ? [
            `- ${key} · ${dates(period.window)} · GSC ${search(period.search)}`,
            `- ${key} · GA4 ${channels(period.channels)}`,
          ]
        : [],
    ),
    '',
    '## Dated browser observations',
    '',
    manual.ga4.observedAt
      ? `- GA4 · ${manual.ga4.status} · ${dates(manual.ga4)} KST · daily mean ${number(manual.ga4.average)} · captured ${manual.ga4.observedAt}`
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
      ? `As of ${operations.at} · ${number(operations.newGuides)} new guides, ${number(operations.improvedGuides)} improved, ${number(operations.socialPosts)} social posts. Submitted URLs ${number(operations.submittedUrls)}. Indexed among submissions ${number(operations.indexedSubmittedUrls)} as of ${operations.indexingAsOf ?? 'unverified'}.`
      : 'Operations ledger unverified.',
    '',
    '## Audience checks',
    '',
    'Day | Seven days ending KST | Daily mean | Target | Status',
    '---:|---|---:|---:|---',
    ...report.checkpoints.map((c) =>
      [c.day, c.date, number(c.actual), number(c.goal), c.status].join(' | '),
    ),
    '',
    '## Decisions',
    '',
    'Day | Review date | Mean | Act below | Status | Recommendation',
    '---:|---|---:|---:|---|---',
    ...report.reviews.map((c) =>
      [
        c.day,
        c.date,
        number(c.actual),
        c.day === 90 ? 'Always' : number(c.goal),
        c.status,
        c.recommendation,
      ].join(' | '),
    ),
    '',
    'The 28-day comparisons and legacy daily targets in metrics-latest.json remain separate. Cloudflare visits cannot establish the GA4 goal.',
    '',
  ];
  return lines.filter((line) => line != null).join('\n');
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
