import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeGrowth90 } from '../scripts/reporting/growth-90';

const dimensions = [
  'sessionManualSource',
  'sessionManualMedium',
  'sessionManualCampaignName',
  'sessionManualAdContent',
  'landingPage',
];
function observation(
  source = 'threads',
  medium = 'social',
  campaign = 'leave_by',
  content = 'flight_math',
  path = '/tools/leave-by',
) {
  return {
    dimensionValues: [source, medium, campaign, content, path].map((value) => ({ value })),
    metricValues: [{ value: '3' }, { value: '2' }],
  };
}
function report(rows: ReturnType<typeof observation>[], fields: Record<string, unknown> = {}) {
  const data = {
    dimensionHeaders: dimensions.map((name) => ({ name })),
    metricHeaders: ['sessions', 'engagedSessions'].map((name) => ({ name, type: 'TYPE_INTEGER' })),
    rowCount: rows.length,
    rows,
    metadata: { timeZone: 'Asia/Seoul' },
    ...fields,
  };
  return summarizeGrowth90(new Date('2026-12-27T12:00:00Z'), {
    at: '2026-12-27T11:55:00Z',
    windows: { current: { startDate: '2026-11-27', endDate: '2026-12-24' } },
    periods: {
      current: [
        { name: 'GA4 departure calculator landings', status: 'observed', truncated: false, data },
      ],
    },
  }).acquisition.current;
}

test('only the same approved campaign and landing row identifies a tool arrival', () => {
  const elsewhere = observation('threads', 'social', 'leave_by', 'flight_math', '/blog');
  const unrelated = observation('(direct)', '(none)', '(not set)', '(not set)');
  const bad = [
    elsewhere,
    unrelated,
    observation('threads', 'social', 'ke90'),
    observation('threads', 'social', 'leave_by', 'profile'),
    observation('threads', 'referral'),
  ];
  assert.equal(report(bad).toolArrivals, null);
  const withMatch = report([
    ...bad,
    observation(),
    observation('instagram', 'social', 'leave_by', 'profile'),
  ]);
  assert.equal(withMatch.socialRows, null);
  assert.deepEqual(withMatch.toolArrivals, [
    { source: 'threads', content: 'flight_math', sessions: 3, engaged: 2 },
    { source: 'instagram', content: 'profile', sessions: 3, engaged: 2 },
  ]);
  assert.equal(report([observation(), observation()]).toolArrivals, null);
});

test('missing or restricted measurements are not reported as tool visits', () => {
  for (const fields of [
    { rowCount: 2 },
    { metadata: { timeZone: 'UTC' } },
    { metricHeaders: [] },
    { dimensionHeaders: [] },
    { metadata: { timeZone: 'Asia/Seoul', subjectToThresholding: true } },
    { metadata: { timeZone: 'Asia/Seoul', samplingMetadatas: [{}] } },
  ]) {
    assert.equal(report([observation()], fields).toolArrivals, null);
  }
  const invalid = observation();
  invalid.metricValues[0].value = '1';
  assert.equal(report([invalid]).toolArrivals, null);
});
