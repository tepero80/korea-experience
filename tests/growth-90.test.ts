import test from 'node:test';
import assert from 'node:assert/strict';
import { adsenseReportUrl } from '../scripts/reporting/client';
import { observeGrowth90, summarizeGrowth90 } from '../scripts/reporting/growth-90';

const terminal = { startDate: '2026-12-30', endDate: '2027-01-28' };

test('AdSense delivery uses a single domain-wide provider ratio for the diagnostic period', () => {
  const params = new URL(adsenseReportUrl(terminal, 'delivery')).searchParams;
  assert.deepEqual(params.getAll('dimensions'), ['DOMAIN_NAME']);
  assert.deepEqual(params.getAll('metrics'), [
    'AD_REQUESTS',
    'MATCHED_AD_REQUESTS',
    'IMPRESSIONS',
    'ACTIVE_VIEW_VIEWABILITY',
  ]);
  assert.deepEqual(params.getAll('filters'), ['DOMAIN_NAME==koreaexperience.com']);
  assert.equal(params.get('reportingTimeZone'), 'GOOGLE_TIME_ZONE');
  assert.equal(params.get('currencyCode'), 'USD');
});

const now = new Date('2027-02-01T08:00:00Z');
const observedAt = now.toISOString();
const host = 'koreaexperience.com';
const period = {
  ...terminal,
  estimatedUsd: 40_000,
  pageViews: 30_000_000,
  impressions: 10,
  activeViewPercent: 55,
};
const days = Array.from({ length: 7 }, (_, index) => ({
  date: '2027-01-' + (22 + index),
  pageViews: 700_000 + index * 100_000,
  activeUsers: 23,
}));
const ga4 = { observedAt, hostname: host, timeZone: 'Asia/Seoul', days };
const adsense = {
  observedAt,
  domain: host,
  timeZone: 'America/Los_Angeles',
  currency: 'USD',
  period,
};
const fx = { date: '2027-01-28', krwPerUsd: 1500, source: 'synthetic' };
const earned = Array.from({ length: 8 }, (_, i) => ({
  advertiserId: 'synthetic-' + i,
  earnedKrw: 5_000_000,
  status: 'confirmed-earned',
}));
const direct = {
  observedAt,
  ...terminal,
  earned: [...earned, { ...earned[0], status: 'proposed' }],
};
const manual = { ga4, adsense, fx, direct };

test('historical page views and earned ads remain diagnostics without deciding the visitor goal', () => {
  const report = summarizeGrowth90(now, {}, manual);
  assert.equal(report.status, 'incomplete');
  assert.equal(report.day, 32);
  assert.equal(report.audience.startDate, '2027-01-22');
  assert.equal(report.audience.endDate, '2027-01-28');
  assert.equal(report.audience.source, 'unavailable');
  assert.equal(report.audience.hostname, 'koreaexperience.com');
  assert.equal(report.audience.timeZone, 'Asia/Seoul');
  assert.equal(report.adsense.domain, 'koreaexperience.com');
  assert.equal(report.adsense.timeZone, 'America/Los_Angeles');
  assert.equal(report.audience.metric, 'totalUsers');
  assert.equal(report.audience.latest, null);
  assert.equal(report.audience.average, null);
  assert.equal(report.audience.previousWeek.average, null);
  assert.equal(report.audience.changePercent, null);
  assert.equal(report.pageViews.source, 'browser');
  assert.equal(report.pageViews.metric, 'screenPageViews');
  assert.equal(report.pageViews.average, 1_000_000);
  assert.equal(report.pageViews.latest, 1_300_000);
  assert.equal(report.adsense.estimatedKrw.actual, 60_000_000);
  assert.equal(report.adsense.pageRpmKrw.actual, 2_000);
  assert.equal(report.adsense.pageViews.actual, 30_000_000);
  assert.equal(report.direct.earnedKrw.actual, 40_000_000);
  assert.equal(report.direct.advertisers.actual, 8);
  assert.equal(report.combinedKrw.actual, 100_000_000);
  assert.equal(JSON.stringify(report).includes('synthetic-0'), false);
  assert.equal(summarizeGrowth90(new Date('2027-06-18'), {}, manual).status, 'incomplete');
});

test('old active-user observations cannot stand in for page views', () => {
  const old = days.map(({ date }) => ({ date, activeUsers: 1_000_000 }));
  const result = summarizeGrowth90(now, {}, { ...manual, ga4: { ...ga4, days: old } });
  assert.equal(result.status, 'incomplete');
  assert.equal(result.audience.actual, null);
  assert.equal(result.audience.latest, null);
  assert.equal(result.pageViews.latest, null);
  assert.equal(result.manual.ga4.activeUsersAverage, 1_000_000);
});

test('week comparison needs two complete weeks of page views and a positive denominator', () => {
  const previous = days.map((_, i) => ({
    date: '2027-01-' + (i + 15),
    pageViews: 500_000,
  }));
  const compare = (prior: typeof previous) =>
    summarizeGrowth90(now, {}, { ga4: { ...ga4, days: [...prior, ...days] } }).pageViews;
  assert.equal(compare(previous).previousWeek.average, 500_000);
  assert.equal(compare(previous).changePercent, 100);
  assert.equal(compare(previous.slice(1)).changePercent, null);
  const zero = compare(previous.map((d) => ({ ...d, pageViews: 0 })));
  assert.equal(zero.previousWeek.average, 0);
  assert.equal(zero.changePercent, null);
});

test('the ad mix remains measurable without targets or a revenue decision', () => {
  const single = { ...direct, earned: [{ ...earned[0], earnedKrw: 55_000_000 }] };
  const report = summarizeGrowth90(
    now,
    {},
    {
      ...manual,
      direct: single,
      adsense: { ...adsense, period: { ...period, estimatedUsd: 30_000 } },
    },
  );
  assert.equal(report.direct.advertisers.actual, 1);
  assert.equal(report.adsense.estimatedKrw.actual, 45_000_000);
  assert.equal(report.combinedKrw.actual, 100_000_000);
  assert.equal('goal' in report.combinedKrw, false);
  assert.equal(report.status, 'incomplete');
});

test('verified browser ad requests distinguish coverage from ad visibility', () => {
  const report = summarizeGrowth90(
    now,
    {},
    {
      adsense: {
        ...adsense,
        period: { ...period, requests: 40, matched: 12 },
      },
    },
  );
  assert.equal(report.adsense.delivery?.coveragePercent, 30);
  assert.equal(report.adsense.delivery?.activeViewPercent, 55);
  const bad = summarizeGrowth90(
    now,
    {},
    {
      adsense: {
        ...adsense,
        period: { ...period, requests: 5, matched: 11 },
      },
    },
  );
  assert.equal(bad.adsense.delivery?.coveragePercent, null);
});

test('fresh or stale observations remain separate from their independently settled windows', () => {
  const at = new Date('2026-12-16T05:00:00Z');
  const before = summarizeGrowth90(
    at,
    {},
    {
      ga4: {
        ...ga4,
        observedAt: at.toISOString(),
        days: days.map((d, i) => ({ ...d, date: '2026-12-' + String(i + 9).padStart(2, '0') })),
      },
      adsense: {
        ...adsense,
        observedAt: at.toISOString(),
        period: { ...period, startDate: '2026-11-16', endDate: '2026-12-15' },
      },
    },
  );
  assert.equal(before.day, 0);
  assert.equal(before.audience.endDate, '2026-12-12');
  assert.equal(before.adsense.endDate, '2026-12-11');
  assert.equal(before.manual.ga4.status, 'provisional');
  assert.equal(before.manual.ga4.average, 1_000_000);
  assert.equal(before.manual.adsense.status, 'provisional');
  assert.equal(before.manual.adsense.estimatedUsd, 40_000);
  assert.equal(before.audience.actual, null);
  assert.equal(before.adsense.estimatedUsd, null);
  const staggered = summarizeGrowth90(new Date('2027-02-01T03:00:00Z'), {});
  assert.equal(staggered.audience.endDate, '2027-01-28');
  assert.equal(staggered.adsense.endDate, '2027-01-27');
  assert.equal(staggered.status, 'incomplete');
});

test('no currency, scope, date or identity substitution and no inferred zero or double count', () => {
  for (const invalid of [
    {},
    { fx: { ...fx, date: '2027-02-29' } },
    { fx: { ...fx, date: '2026-12-16' } },
    { fx: { ...fx, source: '' } },
  ]) {
    const report = summarizeGrowth90(now, {}, { ga4, adsense, direct, ...invalid });
    assert.equal(report.adsense.estimatedUsd, 40_000);
    assert.equal(report.adsense.estimatedKrw.actual, null);
    assert.equal(report.combinedKrw.actual, null);
  }
  for (const bad of [
    { ...ga4, days: days.slice(1) },
    { ...ga4, days: [...days, days[0]] },
    { ...ga4, hostname: 'other.example' },
    { ...ga4, timeZone: 'America/Los_Angeles' },
    { ...ga4, observedAt: '2027-01-30T00:00:00Z' },
  ])
    assert.equal(summarizeGrowth90(now, {}, { ga4: bad }).pageViews.average, null);
  for (const bad of [
    { ...adsense, currency: 'KRW' },
    { ...adsense, domain: 'other.example' },
    { ...adsense, timeZone: 'Asia/Seoul' },
    { ...adsense, period: { ...period, startDate: '2027-01-01' } },
  ])
    assert.equal(summarizeGrowth90(now, {}, { adsense: bad }).adsense.estimatedUsd, null);
  for (const bad of [
    { ...direct, endDate: '2027-01-27' },
    { ...direct, earned: [...earned, earned[0]] },
    { ...direct, earned: [{ ...earned[0], status: 'pipeline' }] },
  ])
    assert.equal(summarizeGrowth90(now, {}, { ...manual, direct: bad }).combinedKrw.actual, null);
  const none = summarizeGrowth90(now, {});
  assert.equal(none.status, 'incomplete');
  assert.equal(none.audience.actual, null);
  assert.equal(none.manual.ga4.average, null);
  assert.equal(none.adsense.pageViews.actual, null);
  assert.equal(none.direct.earnedKrw.actual, null);
  assert.ok(none.warnings.length > 0);
});

test('checkpoints use the exact Korean date, preserving zero and unknown history', async () => {
  const { growthReports } = await campaignReports(days.map(({ date }) => ({ date, value: 0 })));
  const report = summarizeGrowth90(now, { at: observedAt, growthReports }, manual);
  assert.deepEqual(
    report.checkpoints.map(({ day, date, goal }) => [day, date, goal]),
    [
      [1, '2026-12-28', 8],
      [8, '2027-01-04', 110],
      [15, '2027-01-11', 1571],
      [22, '2027-01-18', 22425],
      [29, '2027-01-25', 320053],
      [32, '2027-01-28', 1000000],
    ],
  );
  assert.deepEqual(
    report.reviews.map(({ day }) => day),
    [1, 8, 15, 22, 29, 32],
  );
  assert.equal(report.checkpoints[0].actual, null);
  assert.equal(report.checkpoints.at(-1)?.actual, 0);
  assert.equal(report.status, 'incomplete');
  assert.equal(report.audience.latest, 0);
  assert.equal(report.audience.average, 0);
  assert.equal(report.audience.gap, 1_000_000);
  assert.equal(report.reviews[0].status, 'unverified');
  assert.equal(report.reviews.at(-1)?.status, 'review');
  assert.doesNotMatch(JSON.stringify(report.reviews), /revenue|adsense|advertis/i);
});

function dailyData(metric: string, observations: { date: string; value: number }[]) {
  return {
    rowCount: observations.length,
    dimensionHeaders: [{ name: 'date' }],
    metricHeaders: [{ name: metric, type: 'TYPE_INTEGER' }],
    metadata: { timeZone: 'Asia/Seoul' },
    rows: observations.map(({ date, value }) => ({
      dimensionValues: [{ value: date.replaceAll('-', '') }],
      metricValues: [{ value: String(value) }],
    })),
  };
}

async function campaignReports(visitors = days.map(({ date }) => ({ date, value: 42 }))) {
  const calls: unknown[] = [];
  const transport: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.hostname === 'analyticsdata.googleapis.com') {
      const body = JSON.parse(String(init?.body));
      calls.push([
        body.dateRanges,
        body.dimensionFilter.filter.stringFilter.value,
        body.dimensions,
        body.metrics,
      ]);
      return Response.json(
        body.metrics[0].name === 'totalUsers'
          ? dailyData('totalUsers', visitors)
          : dailyData(
              'screenPageViews',
              days.map(({ date }) => ({ date, value: 100 })),
            ),
      );
    }
    if (url.searchParams.has('metrics', 'ACTIVE_VIEW_VIEWABILITY'))
      return new Response(null, { status: 429 });
    calls.push([
      url.searchParams.get('startDate.day'),
      url.searchParams.get('endDate.day'),
      url.searchParams.getAll('filters'),
    ]);
    return Response.json({
      headers: [
        { name: 'DATE' },
        { name: 'DOMAIN_NAME' },
        { name: 'ESTIMATED_EARNINGS', currencyCode: 'USD' },
        { name: 'PAGE_VIEWS' },
        { name: 'PAGE_VIEWS_RPM', currencyCode: 'USD' },
      ],
      totalMatchedRows: '30',
      rows: Array.from({ length: 30 }, (_, i) => ({
        cells: [
          new Date(Date.parse('2026-12-30') + i * 86400000).toISOString().slice(0, 10),
          host,
          i ? '1' : '0',
          '10',
          '9999',
        ].map((value) => ({ value })),
      })),
    });
  };
  const growthReports = await observeGrowth90(now, { ga: 'fixture', ads: 'fixture' }, transport);
  return { calls, growthReports };
}

test('API reports stay scoped, preserve explicit zero days and isolate unavailable viewability', async () => {
  const { calls, growthReports } = await campaignReports();
  const result = summarizeGrowth90(now, { at: observedAt, growthReports }, { fx });
  assert.deepEqual(calls, [
    [
      [{ startDate: '2026-12-28', endDate: '2027-01-28' }],
      host,
      [{ name: 'date' }],
      [{ name: 'screenPageViews' }],
    ],
    [
      [{ startDate: '2026-12-28', endDate: '2027-01-28' }],
      host,
      [{ name: 'date' }],
      [{ name: 'totalUsers' }],
    ],
    ['30', '28', ['DOMAIN_NAME==koreaexperience.com']],
  ]);
  assert.equal(result.audience.source, 'api');
  assert.equal(result.audience.actual, 42);
  assert.equal(result.pageViews.latest, 100);
  const wrong = (update: object) => {
    const copy = structuredClone(growthReports);
    Object.assign(copy.ga4.report.data!, update);
    return summarizeGrowth90(now, { at: observedAt, growthReports: copy }).pageViews.average;
  };
  assert.equal(wrong({ metricHeaders: [{ name: 'activeUsers' }] }), null);
  assert.equal(wrong({ dimensionHeaders: [{ name: 'dateHour' }] }), null);
  assert.equal(wrong({ rowCount: 20 }), null);
  const duplicate = [...growthReports.ga4.report.data!.rows];
  duplicate[0] = duplicate[1];
  assert.equal(wrong({ rows: duplicate }), null);
  const premature = summarizeGrowth90(now, { at: '2027-01-30T00:00:00Z', growthReports });
  assert.equal(premature.audience.actual, null);
  assert.equal(premature.adsense.estimatedUsd, null);
  assert.equal(result.adsense.estimatedUsd, 29);
  assert.equal(result.adsense.pageRpmKrw.actual, 145_000);
  assert.equal(result.adsense.delivery, null);
  growthReports.adsense.report.data!.rows.pop();
  growthReports.ga4.report.data!.metadata.subjectToThresholding = true;
  const incomplete = summarizeGrowth90(now, { at: observedAt, growthReports });
  assert.equal(incomplete.adsense.estimatedUsd, null);
  assert.equal(incomplete.pageViews.average, null);
  assert.equal(incomplete.audience.actual, 42);
  const legacy = {
    ga4: growthReports.ga4,
    adsense: growthReports.adsense,
    delivery: growthReports.delivery,
  };
  legacy.ga4.report.data!.metadata.subjectToThresholding = false;
  const previous = summarizeGrowth90(now, { at: observedAt, growthReports: legacy });
  assert.equal(previous.pageViews.latest, 100);
  assert.equal(previous.audience.actual, null);
  assert.equal(previous.status, 'incomplete');
});

test('January 28 and the January 22–28 mean can disagree, even before Pacific settlement', async () => {
  const at = new Date('2027-01-31T15:00:00Z');
  for (const [first, last, daily, sustained] of [
    [0, 1_000_000, 'reached', 'below'],
    [2_000_000, 999_999, 'below', 'reached'],
  ] as const) {
    const { growthReports } = await campaignReports(
      days.map(({ date }, i) => ({ date, value: i === 6 ? last : first })),
    );
    const metrics = { at: at.toISOString(), growthReports };
    const report = summarizeGrowth90(at, metrics);
    assert.equal(report.status, 'reached');
    assert.equal(report.final.daily.date, '2027-01-28');
    assert.equal(report.final.daily.status, daily);
    assert.equal(report.final.daily.actual, last);
    assert.equal(report.final.daily.gap, 1_000_000 - last);
    assert.equal(report.final.sustained.startDate, '2027-01-22');
    assert.equal(report.final.sustained.endDate, '2027-01-28');
    assert.equal(report.final.sustained.actual, (6 * first + last) / 7);
    assert.equal(report.final.sustained.status, sustained);
    assert.equal(report.checkpoints.at(-1)?.status, daily);
    assert.equal(report.reviews.at(-1)?.status, 'review');
    assert.equal(report.combinedKrw.actual, null);
    assert.equal(summarizeGrowth90(new Date('2027-06-18'), metrics, manual).status, 'reached');
  }
  const early = summarizeGrowth90(new Date('2027-01-31T14:59:59Z'), {});
  assert.equal(early.status, 'awaiting-settlement');
  assert.equal(early.final.daily.status, 'pending');
  assert.equal(early.final.sustained.status, 'pending');
});

test('only complete adjacent KST weeks of daily total users support a trend', async () => {
  const previous = days.map((_, i) => ({ date: '2027-01-' + (i + 15), value: 50 }));
  const current = days.map(({ date }) => ({ date, value: 100 }));
  const compare = async (rows: typeof current) => {
    const { growthReports } = await campaignReports(rows);
    return summarizeGrowth90(now, { at: observedAt, growthReports }, manual);
  };
  const both = await compare([...current, ...previous]);
  assert.equal(both.audience.previousWeek.average, 50);
  assert.equal(both.audience.changePercent, 100);
  assert.equal((await compare([...previous.slice(1), ...current])).audience.changePercent, null);
  const zero = await compare([...previous.map((row) => ({ ...row, value: 0 })), ...current]);
  assert.equal(zero.audience.previousWeek.average, 0);
  assert.equal(zero.audience.changePercent, null);
  const partial = await compare([...previous, ...current.slice(1)]);
  assert.equal(partial.audience.daily.actual, 100);
  assert.equal(partial.audience.observedDays, 6);
  assert.equal(partial.audience.average, null);
  assert.equal(partial.audience.changePercent, null);
  assert.equal(partial.final.sustained.status, 'unknown');
  assert.equal(partial.status, 'incomplete');
  const missingLatest = await compare(current.slice(0, -1));
  assert.equal(missingLatest.audience.latest, null);
  assert.equal(missingLatest.final.daily.status, 'unknown');
  assert.equal(missingLatest.status, 'incomplete');
});

test('invalid, restricted or mismatched reports cannot establish daily visitors', async () => {
  const { growthReports } = await campaignReports();
  const original = growthReports.visitors;
  const data = original.report.data!;
  const unknown = (update: object, at = observedAt) => {
    const visitors = { ...original, ...update };
    const result = summarizeGrowth90(
      now,
      { at, growthReports: { ...growthReports, visitors } },
      manual,
    );
    assert.equal(result.audience.latest, null);
    assert.equal(result.audience.average, null);
    assert.equal(result.audience.source, 'unavailable');
    assert.equal(result.status, 'incomplete');
  };
  unknown({}, '2027-01-31T14:59:59Z');
  unknown({}, '2027-02-02T00:00:00Z');
  unknown({ hostname: 'www.koreaexperience.com' });
  unknown({ window: { ...original.window, startDate: '2027-01-22' } });
  unknown({ window: { ...original.window, endDate: '2027-01-29' } });
  unknown({ report: { ...original.report, status: 'unavailable' } });
  unknown({ report: { ...original.report, truncated: true } });
  const malformed = (update: object) =>
    unknown({ report: { ...original.report, data: { ...data, ...update } } });
  for (const metric of ['screenPageViews', 'activeUsers', 'sessions'])
    malformed({ metricHeaders: [{ name: metric }] });
  malformed({ metricHeaders: [{ name: 'totalUsers', type: 'TYPE_CURRENCY' }] });
  malformed({ metricHeaders: [{ name: ['totalUsers'] }] });
  malformed({ dimensionHeaders: [{ name: 'dateHour' }] });
  malformed({ dimensionHeaders: [{ name: ['date'] }] });
  malformed({ rowCount: 8 });
  malformed({ rowCount: null });
  malformed({ metadata: undefined });
  for (const change of [
    { timeZone: 'UTC' },
    { subjectToThresholding: true },
    { subjectToThresholding: 0 },
    { dataLossFromOtherRow: true },
    { dataLossFromOtherRow: null },
    { samplingMetadatas: [{}] },
    { samplingMetadatas: {} },
    { dataTruncationReasons: [{}] },
    { schemaRestrictionResponse: { activeMetricRestrictions: [{}] } },
    { schemaRestrictionResponse: false },
    { emptyReason: 'NO_DATA' },
  ])
    malformed({ metadata: { ...data.metadata, ...change } });
  for (const row of [
    data.rows[1],
    { ...data.rows[0], dimensionValues: [{ value: '20270129' }] },
    { ...data.rows[0], dimensionValues: [{ value: '20270122' }, { value: '20270123' }] },
    { ...data.rows[0], metricValues: [{ value: '-1' }] },
    { ...data.rows[0], metricValues: [{ value: '1.5' }] },
    { ...data.rows[0], metricValues: [{ value: '1' }, { value: '2' }] },
  ])
    malformed({ rows: [row, ...data.rows.slice(1)] });
  data.metadata = {
    timeZone: 'Asia/Seoul',
    subjectToThresholding: false,
    dataLossFromOtherRow: false,
    schemaRestrictionResponse: {},
    samplingMetadatas: [],
  };
  assert.equal(summarizeGrowth90(now, { at: observedAt, growthReports }).audience.actual, 42);
});

test('AdSense diagnostics use period earnings before daily rounding, including explicit zero', async () => {
  const { growthReports } = await campaignReports();
  const data = growthReports.adsense.report.data!;
  const summary = () => summarizeGrowth90(now, { at: observedAt, growthReports }, { fx, direct });
  data.totals = { cells: [{}, {}, { value: '29.01' }, { value: '300' }, {}] };
  const result = summary();
  assert.equal(result.adsense.estimatedUsd, 29.01);
  assert.equal(result.adsense.estimatedKrw.actual, 43_515);
  assert.equal(result.adsense.pageViews.actual, 300);
  assert.equal(result.adsense.pageRpmKrw.actual, 145_050);
  assert.equal(result.combinedKrw.actual, 40_043_515);
  for (const row of data.rows) row.cells[2].value = '0.00';
  data.rows[0].cells[2].value = '0.01';
  data.totals.cells[2].value = '0.00';
  assert.equal(summary().adsense.estimatedUsd, 0);
});

test('AdSense totals require valid metrics, matching page views and complete USD rows', async () => {
  const { growthReports } = await campaignReports();
  const data = growthReports.adsense.report.data!;
  const assertUnscored = (totals: unknown) => {
    data.totals = totals;
    const result = summarizeGrowth90(now, { at: observedAt, growthReports }, manual);
    assert.equal(result.adsense.estimatedUsd, null);
    assert.equal(result.adsense.estimatedKrw.actual, null);
    assert.equal(result.combinedKrw.actual, null);
  };
  const totals = (usd: string, views: string) => ({
    cells: [{}, {}, { value: usd }, { value: views }, {}],
  });
  assertUnscored(null);
  assertUnscored({ cells: [] });
  assertUnscored({ cells: { 2: { value: '29.01' }, 3: { value: '300' } } });
  assertUnscored(totals('', '300'));
  assertUnscored(totals('29.01', '300.5'));
  assertUnscored(totals('29.01', '299'));
  data.headers[2].currencyCode = 'KRW';
  assertUnscored(totals('29.01', '300'));
  data.headers[2].currencyCode = 'USD';
  data.rows.shift();
  data.totalMatchedRows = '29';
  assertUnscored(totals('29.01', '290'));
});

test('acquisition and the operations ledger stay separately dated and contain no raw labels, queries or contacts', () => {
  const rows = [{ channel: 'Organic Search', sessions: 250, engagedSessions: 180 }];
  const channels = { ...terminal, rows };
  const gsc = {
    ...terminal,
    site: 'sc-domain:koreaexperience.com',
    observedAt,
    timeZone: 'America/Los_Angeles',
    clicks: 3,
    impressions: 30,
    query: 'sensitive',
  };
  const ledger = {
    at: observedAt,
    periodStart: '2026-12-28',
    periodEnd: '2027-01-28',
    newGuides: 4,
    improvedGuides: 6,
    socialPosts: null,
    socialScheduled: 18,
    socialAwaitingVerification: -1,
    submittedUrls: 4,
    indexedSubmittedUrls: 2,
    indexingAsOf: '2027-01-26',
    contacts: 'sensitive',
  };
  const result = summarizeGrowth90(now, {}, { ...manual, ga4: { ...ga4, channels }, gsc }, ledger);
  assert.equal(result.manual.gsc?.ctrPercent, 10);
  assert.deepEqual(result.manual.channels?.rows, rows);
  assert.equal(result.operations?.improvedGuides, 6);
  assert.equal(result.operations?.socialPosts, null);
  assert.equal(result.operations?.socialScheduled, 18);
  assert.equal(result.operations?.socialAwaitingVerification, null);
  assert.equal(result.operations?.indexedSubmittedUrls, 2);
  assert.equal(JSON.stringify(result).includes('sensitive'), false);
  const bad = summarizeGrowth90(
    now,
    {},
    {
      ga4: { ...ga4, channels: { ...channels, rows: [{ ...rows[0], channel: 'sensitive' }] } },
      gsc: { ...gsc, site: 'sc-domain:other.example' },
    },
    { ...ledger, indexingAsOf: null },
  );
  assert.equal(bad.manual.gsc, null);
  assert.equal(bad.manual.channels, null);
  assert.equal(bad.operations?.indexedSubmittedUrls, null);
  assert.equal(JSON.stringify(bad).includes('sensitive'), false);
});

test('28-day Web and GA4 acquisition stay separate from the score and partial rows are suppressed', () => {
  const windows = {
    current: { startDate: '2027-01-02', endDate: '2027-01-29' },
    previous: { startDate: '2026-12-05', endDate: '2027-01-01' },
  };
  const search = {
    name: 'GSC site totals',
    status: 'observed' as const,
    data: { rows: [{ clicks: 0, impressions: 26, position: 5 }] },
  };
  const channels = {
    name: 'GA4 acquisition channels',
    status: 'observed' as const,
    data: {
      metadata: { timeZone: 'Asia/Seoul' },
      rows: [
        {
          dimensionValues: [{ value: 'Referral' }],
          metricValues: [{ value: '12' }, { value: '7' }],
        },
      ],
    },
  };
  const periods = {
    current: [search, channels],
    previous: [
      { ...search, truncated: true },
      { ...channels, truncated: true },
    ],
  };
  const result = summarizeGrowth90(now, { at: observedAt, windows, periods });
  assert.equal(result.acquisition.current.search?.clicks, 0);
  assert.equal(result.acquisition.current.channels?.[0].sessions, 12);
  assert.equal(result.acquisition.previous.search, null);
  assert.equal(result.acquisition.previous.channels, null);
  assert.equal(result.audience.actual, null);
});

test('manual daily domain metrics require all 30 days and compute weighted page RPM', () => {
  const rows = Array.from({ length: 30 }, (_, i) => ({
    date: new Date(Date.parse('2026-12-30') + 86400000 * i).toISOString().slice(0, 10),
    pageViews: i ? 10 : 110,
    estimatedUsd: i ? 1 : 11,
  }));
  const input = { ...adsense, period: undefined, days: rows };
  const report = summarizeGrowth90(now, {}, { adsense: input, fx });
  assert.equal(report.adsense.pageViews.actual, 400);
  assert.equal(report.adsense.pageRpmKrw.actual, 150_000);
  assert.equal(
    summarizeGrowth90(now, {}, { adsense: { ...input, days: rows.slice(1) } }).adsense.estimatedUsd,
    null,
  );
  assert.equal(
    summarizeGrowth90(now, {}, { adsense: { ...input, days: [...rows, rows[0]] } }).adsense
      .estimatedUsd,
    null,
  );
});

test('API Active View uses a provider ratio and the launch day decision uses visitors independently', async () => {
  const at = new Date('2027-01-03T10:00:00Z');
  const transport: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.hostname === 'analyticsdata.googleapis.com') {
      const metric = JSON.parse(String(init?.body)).metrics[0].name;
      return Response.json(
        dailyData(
          metric,
          days.map((_, i) => ({
            date: '2026-12-' + (24 + i),
            value: metric === 'totalUsers' ? visitors : 1_000_000,
          })),
        ),
      );
    }
    if (url.searchParams.has('metrics', 'ACTIVE_VIEW_VIEWABILITY'))
      return Response.json({
        headers: [
          'DOMAIN_NAME',
          'AD_REQUESTS',
          'MATCHED_AD_REQUESTS',
          'IMPRESSIONS',
          'ACTIVE_VIEW_VIEWABILITY',
        ].map((name) => ({ name })),
        rows: [{ cells: [host, '100', '80', '72', '0.6'].map((value) => ({ value })) }],
      });
    return new Response(null, { status: 403 });
  };
  let visitors = 0;
  for (const [value, expected] of [
    [7, 'action'],
    [8, 'on-track'],
  ] as const) {
    visitors = value;
    const growthReports = await observeGrowth90(at, { ga: 'fixture', ads: 'fixture' }, transport);
    const result = summarizeGrowth90(at, { at: at.toISOString(), growthReports });
    assert.equal(result.audience.daily.actual, value);
    assert.equal(result.audience.sustained.actual, value);
    assert.equal(result.final.daily.actual, null);
    assert.equal(result.final.sustained.actual, null);
    assert.equal(result.status, 'awaiting-settlement');
    assert.equal(result.adsense.delivery?.coveragePercent, 80);
    assert.equal(result.adsense.delivery?.activeViewPercent, 60);
    assert.equal(result.reviews[0].status, expected);
    assert.equal(result.reviews[1].status, 'pending');
    assert.equal(result.adsense.estimatedUsd, null);
  }
});

test('pending deadlines, unavailable FX, confirmed capture and delivery signals remain actionable', async () => {
  const early = summarizeGrowth90(new Date('2026-12-28T14:00:00Z'), {});
  assert.equal(early.checkpoints[0].status, 'pending');
  const report = summarizeGrowth90(now, {}, manual);
  assert.equal(report.direct.observedAt, observedAt);
  assert.equal(report.adsense.delivery?.source, 'browser');
  assert.equal(report.adsense.delivery?.activeViewPercent, 55);
  assert.equal(report.adsense.delivery?.requests, null);
  const transport: typeof fetch = async (input) => {
    const url = new URL(String(input));
    if (url.searchParams.has('metrics', 'ACTIVE_VIEW_VIEWABILITY'))
      return Response.json({
        headers: [
          'DOMAIN_NAME',
          'AD_REQUESTS',
          'MATCHED_AD_REQUESTS',
          'IMPRESSIONS',
          'ACTIVE_VIEW_VIEWABILITY',
        ].map((name) => ({ name })),
        rows: [{ cells: [host, '100', '0', '0', '0'].map((value) => ({ value })) }],
      });
    return new Response(null, { status: 403 });
  };
  const growthReports = await observeGrowth90(now, { ads: 'fixture' }, transport);
  const issue = summarizeGrowth90(now, { at: observedAt, growthReports }, manual);
  assert.match(issue.warnings.join(' '), /matched/i);
  assert.equal(issue.adsense.delivery?.source, 'api');
  growthReports.delivery.window.startDate = '2027-01-02';
  const mismatch = summarizeGrowth90(now, { at: observedAt, growthReports });
  assert.equal(mismatch.adsense.delivery, null);
});

const sprint = Array.from({ length: 32 }, (_, index) => ({
  date: new Date(Date.UTC(2026, 11, 28 + index)).toISOString().slice(0, 10),
  value: 8,
}));

test('a settled crossing survives a later fall, a missing final day and unsorted rows', async () => {
  const observations = sprint.map((row, i) => ({
    ...row,
    value: i === 1 ? 1_000_000 : i === 9 || i === 14 ? 1_200_000 : 3,
  }));
  const { growthReports } = await campaignReports(observations.slice().reverse());
  const result = summarizeGrowth90(now, { at: observedAt, growthReports });
  assert.equal(result.status, 'reached');
  assert.deepEqual(result.audience.firstReached, { date: '2026-12-29', actual: 1_000_000 });
  assert.deepEqual(result.audience.peak, { date: '2027-01-06', actual: 1_200_000 });
  assert.equal(result.audience.peakGap, 0);
  assert.deepEqual(result.audience.missingDates, []);
  assert.equal(result.audience.daily.actual, 3);
  assert.equal(result.final.daily.status, 'below');
  assert.equal(result.final.sustained.actual, 3);
  assert.equal(result.audience.dailyMultiplierNeeded, null);
  const noFinal = await campaignReports(observations.slice(0, -1));
  const reached = summarizeGrowth90(now, { at: observedAt, growthReports: noFinal.growthReports });
  assert.equal(reached.status, 'reached');
  assert.deepEqual(reached.audience.firstReached, result.audience.firstReached);
  assert.equal(reached.final.daily.status, 'unknown');
  assert.deepEqual(reached.audience.missingDates, ['2027-01-28']);
  const noStart = await campaignReports(observations.slice(1));
  const partial = summarizeGrowth90(now, { at: observedAt, growthReports: noStart.growthReports });
  assert.equal(partial.status, 'reached');
  assert.deepEqual(partial.audience.firstObservedReach, result.audience.firstReached);
  assert.equal(partial.audience.firstReached, null);
  assert.deepEqual(partial.audience.missingDates, ['2026-12-28']);
});

test('only 32 settled dates without a crossing establish a miss', async () => {
  const { growthReports } = await campaignReports(sprint);
  const report = summarizeGrowth90(now, { at: observedAt, growthReports });
  assert.equal(report.status, 'below');
  assert.equal(report.day, 32);
  assert.equal(report.totalDays, 32);
  assert.equal(report.finalSettlementDate, '2027-02-01');
  assert.equal(report.audience.firstObservedReach, null);
  assert.equal(report.audience.peakGap, 999_992);
  assert.equal(report.audience.dailyMultiplierNeeded, null);
  const missing = await campaignReports(sprint.slice(0, -1));
  const partial = summarizeGrowth90(now, { at: observedAt, growthReports: missing.growthReports });
  assert.equal(partial.status, 'incomplete');
  assert.equal(partial.audience.daily.actual, null);
  assert.equal(partial.audience.daily.gap, null);
  assert.equal(partial.final.daily.status, 'unknown');
  assert.deepEqual(partial.audience.missingDates, ['2027-01-28']);
});

async function liveReport(
  timestamp: string,
  observations: { date: string; value: number }[],
) {
  const at = new Date(timestamp);
  const transport: typeof fetch = async (_, init) => {
    const body = JSON.parse(String(init?.body));
    const { startDate, endDate } = body.dateRanges[0];
    const rows = observations.filter(({ date }) => date >= startDate && date <= endDate);
    return Response.json(dailyData(body.metrics[0].name, rows));
  };
  const growthReports = await observeGrowth90(at, { ga: 'fixture' }, transport);
  const summary = () => summarizeGrowth90(at, { at: timestamp, growthReports });
  return { growthReports, report: summary(), summary };
}

test('prelaunch records and provisional crossings stay outside the goal until KST D-4', async () => {
  const rows = [
    { date: '2026-12-24', value: 2_000_000 },
    { date: '2026-12-28', value: 1_000_000 },
  ];
  const { report, growthReports, summary } = await liveReport('2026-12-27T15:00:00Z', rows);
  assert.equal(report.day, 1);
  assert.equal(report.status, 'awaiting-settlement');
  assert.equal(report.audience.daily.status, 'pending');
  assert.equal(report.audience.actual, null);
  assert.equal(report.audience.peak, null);
  assert.equal(report.audience.firstObservedReach, null);
  assert.equal(report.audience.dailyMultiplierNeeded, null);
  assert.deepEqual(report.audience.missingDates, []);
  assert.deepEqual(report.audience.provisional, [{ date: '2026-12-28', actual: 1_000_000 }]);
  assert.equal(report.checkpoints[0].status, 'pending');
  growthReports.provisionalVisitors!.report.data!.metadata.subjectToThresholding = true;
  assert.deepEqual(summary().audience.provisional, [{ date: '2026-12-28', actual: null }]);
  const settled = await liveReport('2026-12-31T15:00:00Z', rows);
  assert.equal(settled.report.status, 'reached');
  assert.equal(settled.report.audience.peak?.date, '2026-12-28');
  assert.equal(settled.report.audience.firstReached?.date, '2026-12-28');
  assert.equal(settled.report.audience.provisional.length, 4);
});

test('needed daily growth uses elapsed intervals and only the latest settled count', async () => {
  const values = [8, 100, 0];
  const rows = values.map((value, i) => ({ ...sprint[i], value }));
  const dayOne = await liveReport('2026-12-31T15:00:00Z', rows);
  assert.equal(dayOne.report.audience.dailyMultiplierNeeded, (1_000_000 / 8) ** (1 / 31));
  const dayTwo = await liveReport('2027-01-01T15:00:00Z', rows);
  assert.equal(dayTwo.report.audience.dailyMultiplierNeeded, (1_000_000 / 100) ** (1 / 30));
  assert.equal(dayTwo.report.audience.average, null);
  const dayThree = await liveReport('2027-01-02T15:00:00Z', rows);
  assert.equal(dayThree.report.audience.dailyMultiplierNeeded, null);
  assert.equal(dayThree.report.audience.daily.gap, 1_000_000);
  const dayFour = await liveReport('2027-01-03T15:00:00Z', rows);
  assert.equal(dayFour.report.audience.dailyMultiplierNeeded, null);
  assert.equal(dayFour.report.audience.daily.gap, null);
  assert.deepEqual(dayFour.report.audience.missingDates, ['2026-12-31']);
});

test('the final date settles precisely on Feb 1 KST with no post-campaign days counted', async () => {
  const observations = [
    ...sprint.slice(0, -1),
    { date: '2027-01-28', value: 1_000_000 },
    { date: '2027-01-29', value: 2_000_000 },
  ];
  const early = await liveReport('2027-01-31T14:59:59Z', observations);
  assert.equal(early.report.status, 'awaiting-settlement');
  assert.equal(early.report.final.daily.status, 'pending');
  assert.deepEqual(early.report.audience.provisional, [{ date: '2027-01-28', actual: 1_000_000 }]);
  assert.equal(early.report.audience.peak?.actual, 8);
  const closed = await liveReport('2027-01-31T15:00:00Z', observations);
  assert.equal(closed.report.status, 'reached');
  assert.equal(closed.report.audience.firstReached?.date, '2027-01-28');
  assert.equal(closed.report.audience.peak?.actual, 1_000_000);
  assert.deepEqual(closed.report.audience.provisional, []);
  assert.equal(closed.growthReports.provisionalVisitors, undefined);
});
