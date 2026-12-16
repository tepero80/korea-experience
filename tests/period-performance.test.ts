import assert from 'node:assert/strict';
import test from 'node:test';
import { adsenseReportUrl, type ReportResult } from '../scripts/reporting/client';
import { summarizeGrowth90 } from '../scripts/reporting/growth-90';

const now = new Date('2027-02-02T10:00:00Z');
const window = { startDate: '2027-01-02', endDate: '2027-01-29' };
const origin = 'koreaexperience.com';
const headers = (names: string[]) => names.map((name) => ({ name }));
const values = (...values: string[]) => values.map((value) => ({ value }));
const metadata = { timeZone: 'Asia/Seoul' };
const current = (reports: ReportResult[]) => {
  const metrics = {
    at: now.toISOString(),
    periods: { current: reports },
    windows: { current: window },
  };
  return summarizeGrowth90(now, metrics).acquisition.current;
};

test('the audience is the aggregate for the window, and only public English guides reach the ranking', () => {
  const totals = {
    name: 'GA4 audience and views',
    status: 'observed' as const,
    data: {
      metadata,
      metricHeaders: headers(['activeUsers', 'screenPageViews']),
      rowCount: 1,
      rows: [{ metricValues: values('23', '110') }],
    },
  };
  const slug = 'first-trip-to-korea-planning-guide';
  const views = {
    name: 'GA4 guide views',
    status: 'observed' as const,
    data: {
      metadata,
      dimensionHeaders: headers(['pagePath']),
      metricHeaders: headers(['screenPageViews']),
      rows: [
        '/blog/' + slug,
        '/blog/' + slug + '/',
        '/blog/secret-word',
        '/community/account',
        '/blog/' + slug + '?secret=1',
      ].map((path) => ({ dimensionValues: values(path), metricValues: values('7') })),
    },
  };
  const report = current([totals, views]);
  assert.deepEqual(report.audience, { activeUsers: 23, pageViews: 110 });
  assert.deepEqual(report.popular, [{ slug, views: 14 }]);
  assert.doesNotMatch(JSON.stringify(report), /secret|community/);
  assert.equal(current([{ ...views, truncated: true }]).popular, null);
  assert.equal(
    current([
      {
        ...totals,
        data: { ...totals.data, metadata: { ...metadata, subjectToThresholding: true } },
      },
    ]).audience,
    null,
  );
  assert.equal(current([{ ...totals, data: { ...totals.data, rowCount: 2 } }]).audience, null);
});

test('private RPM by market weights earnings by views and rejects wrong domains, units and duplicate rows', () => {
  const params = new URL(adsenseReportUrl(window, 'country')).searchParams;
  assert.deepEqual(params.getAll('dimensions'), ['DATE', 'DOMAIN_NAME', 'COUNTRY_CODE']);
  assert.deepEqual(params.getAll('filters'), ['DOMAIN_NAME==koreaexperience.com']);
  const columns = headers([
    'DATE',
    'DOMAIN_NAME',
    'COUNTRY_CODE',
    'ESTIMATED_EARNINGS',
    'PAGE_VIEWS',
    'PAGE_VIEWS_RPM',
  ]).map((h) => ({
    ...h,
    currencyCode:
      h.name === 'ESTIMATED_EARNINGS' || h.name === 'PAGE_VIEWS_RPM' ? 'USD' : undefined,
  }));
  const row = (day: string, host = origin, market = 'KR', earn = '1', views = '100') => ({
    cells: values(day, host, market, earn, views, '10'),
  });
  const ad = {
    name: 'AdSense country revenue',
    status: 'observed' as const,
    data: {
      headers: columns,
      rows: [
        row('2027-01-02'),
        row('2027-01-03', origin, 'KR', '2', '900'),
        row('2027-01-03', origin, 'JP', '0', '0'),
      ],
    },
  };
  const platform = {
    name: 'AdSense site revenue',
    status: 'observed' as const,
    data: {
      headers: columns.map((h) => (h.name === 'COUNTRY_CODE' ? { name: 'PLATFORM_TYPE_CODE' } : h)),
      rows: [row('2027-01-02', origin, 'HighEndMobile')],
    },
  };
  const result = current([ad, platform]);
  assert.deepEqual(result.byCountry, [
    { key: 'KR', estimatedUsd: 3, pageViews: 1000, rpmUsd: 3 },
    { key: 'JP', estimatedUsd: 0, pageViews: 0, rpmUsd: null },
  ]);
  assert.equal(result.byPlatform?.[0].rpmUsd, 10);
  for (const change of [
    { headers: columns.map((h) => ({ ...h, currencyCode: 'KRW' })) },
    { rows: [row('2027-01-02', 'other.example')] },
    { rows: [row('2027-01-02'), row('2027-01-02')] },
    { rows: [row('2027-02-01')] },
    { totalMatchedRows: 10 },
  ])
    assert.equal(current([{ ...ad, data: { ...ad.data, ...change } }]).byCountry, null);
});
