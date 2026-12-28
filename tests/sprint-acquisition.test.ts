import assert from 'node:assert/strict';
import test from 'node:test';
import { summarizeGrowth90 } from '../scripts/reporting/growth-90';
import type { ReportResult } from '../scripts/reporting/client';

const host = 'koreaexperience.com';
const at = '2027-01-01T08:00:00Z';
const current = { startDate: '2026-12-02', endDate: '2026-12-29' };
const previous = { startDate: '2026-11-04', endDate: '2026-12-01' };
const row = (dimensions: string[], metrics = ['5', '3']) => ({
  dimensionValues: dimensions.map((value) => ({ value })),
  metricValues: metrics.map((value) => ({ value })),
});
const arrival = row(['instagram', 'social', 'ke31', 'stage-01--qr', '/play']);
const action = row([host, 'play_start', '/play']);
type Rows = ReturnType<typeof row>[];

function report(landings: Rows, events: Rows): ReportResult[] {
  const result = (name: string, dimensions: string[], metrics: string[], rows: Rows) => ({
    name,
    status: 'observed' as const,
    data: {
      rowCount: rows.length,
      rows,
      dimensionHeaders: dimensions.map((name) => ({ name })),
      metricHeaders: metrics.map((name) => ({ name, type: 'TYPE_INTEGER' })),
      metadata: { timeZone: 'Asia/Seoul' },
    },
  });
  return [
    result(
      'GA4 departure calculator landings',
      [
        'sessionManualSource',
        'sessionManualMedium',
        'sessionManualCampaignName',
        'sessionManualAdContent',
        'landingPage',
      ],
      ['sessions', 'engagedSessions'],
      landings,
    ),
    result(
      'GA4 public events',
      ['hostName', 'eventName', 'pagePath'],
      ['eventCount', 'totalUsers'],
      events,
    ),
  ];
}

function snapshot(reports: ReportResult[], timestamp = at) {
  return summarizeGrowth90(new Date(at), {
    at: timestamp,
    windows: { current, previous },
    periods: { current: reports, previous: report([], []) },
  });
}

test('play arrivals keep each creative and source distinct from actions and scored visitors', () => {
  const data = snapshot(report(
    [
      arrival,
      row(['instagram', 'social', 'ke31', 'stage-01--profile', '/play']),
      row(['friend', 'referral', 'ke31', 'stage-01--link', '/play'], ['2', '0']),
      row(['friend', 'social', 'ke31', 'stage-01--link', '/play']),
      row(['INSTAGRAM', 'social', 'ke31', 'stage-01--qr', '/play']),
      row(['instagram', 'social', 'ke31', 'stage-01--qr', '/play/']),
      row(['instagram', 'social', 'ke90', 'stage-01--qr', '/play']),
      row(['instagram', 'social', 'ke31', 'stage-01--PRIVATE', '/play']),
      row(['instagram', 'social', 'ke31', 'PRIVATE--qr', '/play']),
      row(['instagram', 'social', 'ke31', 'stage-01--qr', '/play#PRIVATE']),
      row(['instagram', 'social', 'ke31', undefined as unknown as string, '/play']),
    ],
    [
      action,
      row([host, 'play_join', '/play'], ['7', '6']),
      row([host, 'play_complete', '/play'], ['0', '0']),
      row(['www.' + host, 'play_share', '/play']),
      row([host, 'play_card', '/play?PRIVATE']),
      row([host, 'play_copy', '/tools']),
      row([host, 'play_PRIVATE', '/play']),
    ],
  ));
  const active = data.acquisition.current;
  assert.deepEqual(active.playArrivals, [
    { source: 'instagram', medium: 'social', content: 'stage-01--qr', sessions: 5, engaged: 3 },
    { source: 'instagram', medium: 'social', content: 'stage-01--profile', sessions: 5, engaged: 3 },
    { source: 'friend', medium: 'referral', content: 'stage-01--link', sessions: 2, engaged: 0 },
  ]);
  assert.deepEqual(active.playEvents, {
    play_start: 5, play_complete: 0, play_copy: null, play_card: null,
    play_share: null, play_invite_open: null, play_join: 7,
  });
  assert.equal(active.debutArrivals, null);
  assert.equal(active.debutEvents, null);
  assert.equal(data.acquisition.previous.playArrivals, null);
  assert.equal(data.acquisition.previous.playEvents, null);
  assert.equal(data.audience.actual, null);
  assert.doesNotMatch(JSON.stringify(data), /PRIVATE/);
});

test('ambiguous play rows and incorrect windows or metadata cannot establish activity', () => {
  const valid = report([arrival], [action]);
  for (const invalid of [
    snapshot([], at),
    snapshot([...valid, ...valid]),
    snapshot(valid, '2026-12-31T08:00:00Z'),
    snapshot(valid.map((r) => ({ ...r, truncated: true }))),
    snapshot(valid.map((r) => ({ ...r, status: 'unavailable' }))),
    snapshot(valid.map((r) => ({ ...r, data: { ...r.data, rowCount: 99 } }))),
    snapshot(valid.map((r) => ({ ...r, data: { ...r.data, metadata: { timeZone: 'UTC' } } }))),
    snapshot(report([arrival, arrival], [action, action])),
    snapshot(report(
      [row(['instagram', 'social', 'ke31', 'stage-01--qr', '/play'], ['2', '3'])],
      [row([host, 'play_share', '/play'], ['2', '3'])],
    )),
  ]) {
    assert.equal(invalid.acquisition.current.playArrivals, null);
    assert.equal(invalid.acquisition.current.playEvents, null);
  }
  const validActions = snapshot(report([arrival, arrival], [action])).acquisition.current;
  assert.equal(validActions.playArrivals, null);
  assert.equal(validActions.playEvents?.play_start, 5);
});
