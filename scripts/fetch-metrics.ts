import fs from 'node:fs';
import { REPORTING_TARGETS, reportingAccessToken, safeReportingError } from './reporting/auth';
import { reportingWindows, contentForReportUrl } from './reporting/report-policy';
import { retainObservedReports, type ReportHistory } from './reporting/history';
import { compareGrowth } from './reporting/growth-comparison';
import { observeGrowthGoals } from './reporting/growth-goals';
import { observeGrowth90, toolLandingDimensions, toolLandingMetrics } from './reporting/growth-90';
import { writeGrowthDashboard } from './reporting/growth-dashboard';
import { collectTraffic } from './reporting/cloudflare-traffic';
import { cloudflareVisitsSnapshot, summarizeCloudflareVisits } from './reporting/cloudflare-visits';
import { summarizeDiscovery } from './reporting/discovery';
import {
  gscReport,
  gaReport,
  adsenseReport,
  readOfficial,
  type ReportResult,
} from './reporting/client';

async function main() {
  const now = new Date(),
    windows = reportingWindows(now);
  let offlineToken: string | null = null,
    authorization: unknown = { status: 'unavailable', reason: 'No persisted reporting grant.' };
  try {
    offlineToken = await reportingAccessToken();
    if (offlineToken)
      authorization = {
        status: 'observed',
        source: 'OS-protected offline OAuth refresh credentials. Tokens stay private.',
      };
  } catch (error) {
    authorization = safeReportingError(error);
  }
  if (process.env.GA4_PROPERTY_ID && process.env.GA4_PROPERTY_ID !== REPORTING_TARGETS.property)
    throw Error('GA4 property is outside the approved reporting resource.');
  if (process.env.ADSENSE_ACCOUNT && process.env.ADSENSE_ACCOUNT !== REPORTING_TARGETS.adsense)
    throw Error('AdSense account is outside the approved reporting resource.');
  const tokens = {
    gsc: offlineToken || process.env.GSC_ACCESS_TOKEN,
    ga: offlineToken || process.env.GA4_ACCESS_TOKEN,
    ads: offlineToken || process.env.ADSENSE_ACCESS_TOKEN,
  };
  const catalog: { id: string; slug: string }[] = JSON.parse(
    fs.readFileSync('public/content-catalog.json', 'utf8'),
  );
  const periods: Record<string, ReportResult[]> = {};
  for (const [period, dates] of Object.entries(windows)) {
    const results = await Promise.all([
      gscReport('GSC site totals', dates, [], tokens.gsc),
      gscReport('GSC pages', dates, ['page'], tokens.gsc),
      gscReport('GSC queries by country/device', dates, ['query', 'country', 'device'], tokens.gsc),
      gaReport('GA4 audience and views', dates, [], ['activeUsers', 'screenPageViews'], tokens.ga),
      gaReport('GA4 guide views', dates, ['pagePath'], ['screenPageViews'], tokens.ga),
      gaReport(
        'GA4 acquisition channels',
        dates,
        ['sessionDefaultChannelGroup'],
        ['sessions', 'engagedSessions'],
        tokens.ga,
      ),
      gaReport(
        'GA4 social campaign landings',
        dates,
        ['sessionManualCampaignName', 'sessionManualSource', 'sessionManualAdContent'],
        ['sessions', 'engagedSessions'],
        tokens.ga,
      ),
      gaReport('GA4 departure calculator landings', dates, toolLandingDimensions, toolLandingMetrics, tokens.ga),
      gaReport(
        'GA4 landing/source/country/device',
        dates,
        [
          'hostName',
          'landingPagePlusQueryString',
          'sessionSourceMedium',
          'country',
          'deviceCategory',
        ],
        ['sessions', 'engagedSessions', 'totalRevenue'],
        tokens.ga,
      ),
      gaReport(
        'GA4 public events',
        dates,
        ['hostName', 'eventName', 'pagePath'],
        ['eventCount', 'totalUsers'],
        tokens.ga,
      ),
      adsenseReport('AdSense site revenue', dates, 'platform', tokens.ads),
      adsenseReport('AdSense country revenue', dates, 'country', tokens.ads),
    ]);
    for (const result of results) {
      if (result.name.startsWith('AdSense ') && result.status === 'observed') {
        result.coverage =
          'Apex domain only; USD; explicitly GOOGLE_TIME_ZONE (America/Los_Angeles). Account-home browser cards may use a different timezone/scope.';
      }
    }
    periods[period] = results;
  }
  const [policy, alerts, sitemaps, growthGoals, growthReports, cloudflare] = await Promise.all([
    readOfficial(
      'AdSense policy issues',
      `https://adsense.googleapis.com/v2/${REPORTING_TARGETS.adsense}/policyIssues`,
      tokens.ads,
    ),
    readOfficial(
      'AdSense account alerts',
      `https://adsense.googleapis.com/v2/${REPORTING_TARGETS.adsense}/alerts`,
      tokens.ads,
    ),
    readOfficial(
      'GSC sitemap submissions',
      `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(REPORTING_TARGETS.site)}/sitemaps`,
      tokens.gsc,
    ),
    observeGrowthGoals(now, tokens),
    observeGrowth90(now, tokens),
    collectTraffic(now),
  ]);
  let visitsSnapshot: unknown = undefined;
  if (fs.existsSync(cloudflareVisitsSnapshot)) {
    try {
      visitsSnapshot = JSON.parse(fs.readFileSync(cloudflareVisitsSnapshot, 'utf8'));
    } catch {
      visitsSnapshot = null;
    }
  }
  const cloudflareVisits = summarizeCloudflareVisits(visitsSnapshot, now);
  const normalizedPages = Object.fromEntries(
    Object.entries(periods).map(([period, results]) => [
      period,
      {
        gsc:
          results.find((r) => r.name === 'GSC pages')?.status === 'observed'
            ? results
                .find((r) => r.name === 'GSC pages')!
                .data?.rows?.map((r: any) => ({
                  contentId: contentForReportUrl(r.keys?.[0] || '', catalog),
                  url: r.keys?.[0],
                  clicks: r.clicks,
                  impressions: r.impressions,
                  ctr: r.ctr,
                  position: r.position,
                })) || []
            : null,
        ga4:
          results.find((r) => r.name === 'GA4 landing/source/country/device')?.status === 'observed'
            ? results
                .find((r) => r.name === 'GA4 landing/source/country/device')!
                .data?.rows?.map((r: any) => ({
                  contentId: contentForReportUrl(r.dimensionValues?.[1]?.value || '', catalog),
                  dimensions: r.dimensionValues,
                  metrics: r.metricValues,
                })) || []
            : null,
      },
    ]),
  );
  const discovery = Object.fromEntries(
    Object.entries(periods).map(([period, results]) => [
      period,
      summarizeDiscovery(results.find((result) => result.name === 'GA4 public events')),
    ]),
  );
  const historyPath = '.private/reports/metrics-last-success.json';
  const [growth, growthExpansion] = await Promise.all(
    ['growth-comparison.json', 'growth-expansion-comparison.json'].map(async (name) => {
      const path = `.private/reports/${name}`;
      if (!fs.existsSync(path)) return { status: 'not-configured' as const };
      try {
        return await compareGrowth(JSON.parse(fs.readFileSync(path, 'utf8')), now, tokens);
      } catch {
        return { status: 'invalid-plan' as const };
      }
    }),
  );
  const previousSuccesses: ReportHistory = fs.existsSync(historyPath)
    ? JSON.parse(fs.readFileSync(historyPath, 'utf8'))
    : {};
  const successes = retainObservedReports(previousSuccesses, now.toISOString(), [
    ...Object.entries(periods).flatMap(([period, results]) =>
      results.map((result) => ({
        key: `${period}/${result.name}`,
        window: windows[period as keyof typeof windows],
        result,
      })),
    ),
    { key: 'policy', result: policy },
    { key: 'alerts', result: alerts },
    { key: 'gsc/sitemaps', result: sitemaps },
    ...Object.entries(growthGoals).map(([name, { report, window }]) => ({
      key: `growth-goals/${name}`,
      window,
      result: report,
    })),
    ...Object.entries(growthReports).map(([name, { report, window }]) => ({
      key: `growth-90/${name}`,
      window,
      result: report,
    })),
    ...(
      [
        ['growth', growth],
        ['growth-expansion', growthExpansion],
      ] as const
    ).flatMap(([key, comparison]) =>
      'periods' in comparison
        ? comparison.periods.flatMap(({ dates, gsc, ga4, landing }) =>
            [gsc, ga4, landing].flatMap(({ report }) =>
              report
                ? [
                    {
                      key: `${key}/${dates.startDate}/${report.name}`,
                      window: dates,
                      result: report,
                    },
                  ]
                : [],
            ),
          )
        : [],
    ),
  ]);
  const growth90 = writeGrowthDashboard(now, {
    at: now.toISOString(),
    cloudflare,
    windows,
    periods,
    growthReports,
  });
  const report = {
    at: now.toISOString(),
    cloudflare,
    windows,
    resources: REPORTING_TARGETS,
    authorization,
    scope:
      'Two adjacent28day windows with a3day freshness buffer. Source timezones/filters/thresholding/coverage remain separate; browser snapshots are not silently combined.',
    privacy:
      'Private raw query/URL data: never commit. Missing rows and unavailable reports never imply zero traffic, no links or retirement eligibility.',
    periods,
    normalizedPages,
    discovery,
    policy,
    alerts,
    sitemaps,
    growth,
    growthExpansion,
    growthGoals: {
      ...growthGoals,
      cloudflareVisits,
      scope: 'Legacy daily benchmarks only. See growth90 for the current goals.',
    },
    growthReports,
    growth90,
    lastSuccess: Object.fromEntries(
      Object.entries(successes).map(([key, value]) => [
        key,
        { at: value.at, window: value.window },
      ]),
    ),
  };
  const folder = `.private/reports/${now.toISOString().slice(0, 10)}`;
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(
    `${folder}/metrics-${now.toISOString().replace(/[:.]/g, '-')}.json`,
    JSON.stringify(report, null, 2),
  );
  fs.writeFileSync('.private/reports/metrics-latest.json', JSON.stringify(report, null, 2));
  fs.writeFileSync(historyPath + '.tmp', JSON.stringify(successes, null, 2));
  fs.renameSync(historyPath + '.tmp', historyPath);
  const settled = cloudflare.ranges.find((row) => row.key === 'settled');
  console.log(
    'Cloudflare settled day · browser',
    settled?.browser ? 'observed' : 'unavailable',
    '· server',
    settled?.server ? 'observed' : 'unavailable',
  );
  for (const [period, results] of Object.entries(periods))
    for (const result of results)
      console.log(
        `${period} | ${result.name}: ${result.status}${result.truncated ? ' (partial)' : ''}`,
      );
  console.log(
    `Policy: ${policy.status}; alerts: ${alerts.status}; GSC sitemap submissions: ${sitemaps.status}. Raw data saved privately.`,
  );
  console.log(`Fixed growth comparison: ${growth.status}`);
  console.log(`Additional guide expansion comparison: ${growthExpansion.status}`);
  console.log(
    `Legacy daily benchmarks: Cloudflare browser snapshot ${cloudflareVisits.status}; GA4 consenting active users ${growthGoals.visitors.status}; AdSense ${growthGoals.revenue.status}.`,
  );
  console.log(
    'Current goals and evidence gaps saved privately in .private/reports/growth-90-latest.md.',
  );
}
main().catch(() => {
  console.error('Reporting execution failed; no credentials or raw provider errors are printed.');
  process.exitCode = 1;
});
