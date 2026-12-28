import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assess, slot, rateSignal, pulsePage } from '../scripts/growth/pulse';
test('hourly windows respect KST rollover, cooldown and consent gaps', () => {
  assert.equal(slot(new Date('2026-12-31T15:20:00Z')), '2027-01-01-00');
  assert.equal(rateSignal(undefined, 1000, 1000, 0.005), false);
  assert.equal(rateSignal(5, 1000, 1000, 0.005), false);
  assert.equal(rateSignal(4, 1000, 1000, 0.005), true);
  assert.equal(rateSignal(1, 15, 30, 0.5), false);
  assert.equal(rateSignal(0, 30, 30, 0.05), true);
});
test('surges require measured history, source-level conversions cannot be inferred from totals', () => {
  assert.deepEqual(assess({ browserVisits: 50, priorVisits: [10, 10, 10] }), ['surge']);
  for (const priorVisits of [[null, null], [0, 0, 0], [3]])
    assert.deepEqual(assess({ browserVisits: 75, priorVisits }), []);
  assert.deepEqual(assess({ browserVisits: 48, priorVisits: [1, 2, 2] }), []);
  assert.deepEqual(
    assess({
      browserVisits: null,
      priorVisits: [],
      matched: true,
      exposures: 1100,
      clicks: 1,
      starts: 40,
      completions: 15,
      sharers: 1,
      engaged: 12,
      baseline: [4, 3, 5],
    }),
    ['change-opening', 'simplify', 'expand'],
  );
  assert.deepEqual(
    assess({
      browserVisits: null,
      priorVisits: [],
      matched: false,
      starts: 300,
      completions: 0,
      ageHours: 90,
      engaged: 0,
    }),
    [],
  );
  assert.deepEqual(
    assess({
      browserVisits: null,
      priorVisits: [],
      matched: true,
      completions: 60,
      sharers: 2,
      ageHours: 72,
      engaged: 0,
    }),
    ['improve-invite', 'reduce'],
  );
});
test('dashboard shows unknown without reflecting arbitrary labels as HTML', () => {
  const h = pulsePage({
    at: '2026-12-29T00:32:00Z',
    stats: {
      browserVisits: null,
      serverHtml: 14,
      browserViews: null,
      priorVisits: [],
      gaHours: null,
      playArrivals: null,
      actions: null,
      sampleInterval: 1,
      end: '2026-12-29T00:00:00Z',
    },
    alarms: [],
    checks: [{ path: '<script>bad', ok: false, status: null }],
    decisions: [],
  });
  assert.ok(h.includes('미확인'));
  assert.ok(!h.includes('<script>bad'));
});

test('the completed hour controls the closing read, all releases keep Play, and retries preserve failures', async () => {
  const { eligibleHour, reportStatus, healthRoutes } = await import('../scripts/growth/pulse');
  assert.equal(eligibleHour(new Date('2027-01-28T15:20:00Z')), true);
  assert.equal(eligibleHour(new Date('2027-01-28T16:20:00Z')), false);
  assert.equal(eligibleHour(new Date('2026-12-27T15:20:00Z')), false);
  assert.ok(healthRoutes.includes('/play'));
  const checks = healthRoutes.map((path) => ({
    path,
    status: path === '/play' ? 503 : 200,
    ok: path !== '/play',
  }));
  assert.equal(reportStatus({ checks }), 1);
  assert.equal(reportStatus({ checks: [] }), 1);
  assert.equal(
    reportStatus({ checks: healthRoutes.map((path) => ({ path, status: 200, ok: true })) }),
    0,
  );
});
