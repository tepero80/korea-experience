import { test } from 'node:test';
import assert from 'node:assert/strict';
import calendar from '../data/growth-calendar.json';
import { operationsForDay } from '../scripts/growth/operations';

test('the calendar has one distinct editorial question for each day and preserves the mix', () => {
  assert.equal(calendar.length, 90);
  assert.equal(new Set(calendar.map((i) => i.question)).size, 90);
  const counts: Record<string, number> = {};
  for (const [i, row] of calendar.entries()) {
    assert.equal(row.day, new Date(Date.UTC(2026, 11, 17 + i)).toISOString().slice(0, 10));
    counts[row.topic] = (counts[row.topic] ?? 0) + 1;
  }
  assert.deepEqual(counts, {
    shopping: 20,
    transport: 15,
    culture: 15,
    season: 15,
    food: 10,
    budget: 8,
    share: 7,
  });
});

test('only dated releases and verified social links count, and the Korean day closes after one new guide', () => {
  const now = new Date('2026-12-28T16:00:00Z');
  const article = { id: 'story', route: '/blog/story', type: 'new' as const };
  const history = [
    { day: '2026-12-27', guides: [{ ...article, id: 'older' }] },
    { day: '2026-12-29', guides: [article] },
  ];
  const report = operationsForDay(now, history, [
    { status: 'scheduled', dueAt: '2026-12-28T04:00:00Z' },
    {
      status: 'published',
      dueAt: '2026-12-28T05:00:00Z',
      verifiedAt: '2026-12-28T06:00:00Z',
      externalLink: 'https://www.threads.com/@example/post/1',
    },
  ]);
  assert.equal(report.newGuides, 1);
  assert.equal(report.socialPosts, 1);
  assert.equal(report.socialScheduled, 0);
  assert.equal(report.socialAwaitingVerification, 1);
  assert.equal(report.today, '2026-12-29');
  assert.equal(report.newGuideAvailable, false);
  assert.equal(operationsForDay(now, [], undefined).newGuideAvailable, true);
  assert.equal(operationsForDay(now, [], undefined).socialPosts, null);
  assert.equal(operationsForDay(now, [], undefined).socialScheduled, null);
  assert.equal(operationsForDay(now, [], undefined).socialAwaitingVerification, null);
  assert.equal(operationsForDay(new Date('2027-01-29T04:00:00Z'), [], []).newGuideAvailable, false);
});

test('the private ledger separates unique reservations, due checks and public links', () => {
  const now = new Date('2026-12-28T04:00:00Z');
  const upcoming = { status: 'scheduled', dueAt: '2026-12-28T11:00:00Z', postId: 'future' };
  const report = operationsForDay(now, [], [
    upcoming,
    upcoming,
    { ...upcoming, dueAt: now.toISOString(), postId: 'due' },
    { ...upcoming, status: 'unknown', postId: 'ambiguous' },
    { ...upcoming, dueAt: '2027-01-29T04:00:00Z', postId: 'outside' },
    { ...upcoming, dueAt: 'bad timestamp', postId: 'invalid' },
    { ...upcoming, postId: undefined },
    { status: 'unverified', dueAt: '2026-12-28T03:30:00Z', postId: 'sent' },
    { status: 'failed', dueAt: '2026-12-27T11:00:00Z' },
  ]);
  assert.equal(report.socialScheduled, 1);
  assert.equal(report.socialAwaitingVerification, 2);
  assert.equal(report.socialPosts, 0);
  assert.equal(JSON.stringify(report).includes('ambiguous'), false);
});

test('a definitive refusal leaves no outstanding post when a replacement goes public', () => {
  const dueAt = '2026-12-28T04:00:00Z';
  const report = operationsForDay(new Date('2026-12-28T04:05:00Z'), [], [
    { dueAt, status: 'rejected' },
    {
      dueAt,
      status: 'published',
      postId: 'replacement',
      externalLink: 'https://www.pinterest.com/pin/123/',
      verifiedAt: '2026-12-28T04:03:00Z',
    },
  ]);
  assert.equal(report.socialPosts, 1);
  assert.equal(report.socialAwaitingVerification, 0);
});

test('the advisory calendar and guide slots respect the sprint dates, preserving the release ledger', () => {
  const before = operationsForDay(new Date('2026-12-27T14:59:59Z'), []);
  assert.equal(before.newGuideAvailable, false);
  assert.equal(before.upcoming[0].day, '2026-12-28');
  const last = operationsForDay(new Date('2027-01-28T14:59:59Z'), []);
  assert.equal(last.newGuideAvailable, true);
  assert.deepEqual(last.upcoming.map((item) => item.day), ['2027-01-28']);
  const after = operationsForDay(new Date('2027-01-28T15:00:00Z'), []);
  assert.equal(after.newGuideAvailable, false);
  assert.deepEqual(after.upcoming, []);
});
