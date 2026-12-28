import assert from 'node:assert/strict';
import test from 'node:test';
import { suggest, performanceMix } from '../scripts/growth/queue';

test('300 fresh pitches rotate categories with room for approved commitments and no false sends', () => {
  const taken = [
    { day: '2026-12-28', channel: 'instagram', time: '11:30' },
    { day: '2026-12-28', channel: 'instagram', time: '20:00' },
  ];
  const plan = suggest('2026-12-28', taken, []);
  assert.equal(new Set(plan.map((r) => r.id)).size, 300);
  assert.equal(plan[0].day, '2026-12-28');
  assert.equal(plan.filter((t) => t.day === '2026-12-28' && t.channel === 'instagram').length, 0);
  assert.equal(new Set(plan.slice(0, 10).map((t) => t.id.split('-')[0])).size, 10);
  assert.ok(
    plan.every(
      (p) =>
        p.state === 'candidate' && p.day <= '2027-01-28' && p.link.includes('utm_campaign=ke31'),
    ),
  );
  assert.equal(new Set(plan.map((p) => p.day + p.channel + p.time)).size, 300);
  assert.deepEqual(suggest('2027-01-29', [], []), []);
});
test('uncertain deliveries hold IDs, and no burst is scheduled to compensate for missed dates', () => {
  const old = [
    {
      id: 'stage-01',
      channel: 'threads',
      day: '2026-12-28',
      time: '11:00',
      status: 'uncertain' as const,
    },
  ];
  const rows = suggest('2027-01-28', [], old);
  assert.equal(rows.length, 10);
  assert.ok(rows.every((p) => p.id !== 'stage-01'));
  assert.equal(performanceMix([9, 15], [10, 20]), true);
  assert.equal(performanceMix([9, null], [10, 20]), false);
});

test('two consecutive observed misses promote new families, but partial data alone cannot', async () => {
  const { adjust, paceTarget } = await import('../scripts/growth/queue');
  const now = new Date('2027-01-06T12:01:00Z'),
    days = { '2027-01-01': 2, '2027-01-02': 5 };
  assert.equal(paceTarget('2027-01-28'), 1000000);
  assert.equal(paceTarget('2026-12-28'), 8);
  assert.equal(adjust(now, days, []).reset, true);
  assert.equal(adjust(now, { '2027-01-01': 1 }, []).reset, false);
  assert.equal(adjust(now, days, [{ id: 'games-03', signals: ['expand'] }]).order[0], 'games');
});

test('an existing late Instagram post preserves the earlier slot and weighted days actually vary', () => {
  const day = '2026-12-28';
  const scheduled = suggest(day, [{ day, time: '20:00', channel: 'instagram' }], []);
  assert.deepEqual(
    scheduled.filter((s) => s.day === day && s.channel === 'instagram').map((s) => s.time),
    ['14:30'],
  );
  const rows = suggest(day, [], [], ['games', 'name']);
  assert.equal(rows.slice(0, 10).filter((r) => r.id.startsWith('games-')).length, 2);
  assert.equal(new Set(rows.map((p) => p.id)).size, 300);
});

test('published count needs a confirmed post, channel and time', async () => {
  const { publishedCount } = await import('../scripts/growth/queue');
  const now = new Date('2026-12-30T09:00:00Z');
  const p = {
    id: 'stage-02',
    channel: 'youtube',
    day: '2026-12-28',
    time: '11:10',
    status: 'published' as const,
    url: 'https://www.youtube.com/shorts/abcdefghijk',
    verifiedAt: '2026-12-28T03:00:00Z',
  };
  assert.equal(publishedCount([p, p, { ...p, id: 'name-01' }], now), 1);
  for (const bad of [
    { channel: 'threads' },
    { url: 'https://koreaexperience.com/play' },
    { verifiedAt: undefined },
    { day: '2026-12-31' },
    { verifiedAt: '2026-12-31T03:00:00Z' },
  ])
    assert.equal(publishedCount([{ ...p, ...bad }], now), 0);
});

test('each planning milestone is the same in the queue and dashboard', async () => {
  const { paceTarget, milestones } = await import('../scripts/reporting/sprint-plan');
  for (const [day, expected] of milestones) assert.equal(paceTarget(day), expected);
});
