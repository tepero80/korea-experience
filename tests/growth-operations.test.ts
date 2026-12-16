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
  const now = new Date('2026-12-17T16:00:00Z');
  const article = { id: 'story', route: '/blog/story', type: 'new' as const };
  const history = [
    { day: '2026-12-16', guides: [{ ...article, id: 'older' }] },
    { day: '2026-12-18', guides: [article] },
  ];
  const report = operationsForDay(now, history, [
    { status: 'scheduled', dueAt: '2026-12-17T04:00:00Z' },
    {
      status: 'published',
      dueAt: '2026-12-17T05:00:00Z',
      verifiedAt: '2026-12-17T06:00:00Z',
      externalLink: 'https://www.threads.com/@example/post/1',
    },
  ]);
  assert.equal(report.newGuides, 1);
  assert.equal(report.socialPosts, 1);
  assert.equal(report.today, '2026-12-18');
  assert.equal(report.newGuideDue, false);
  assert.equal(operationsForDay(now, [], undefined).newGuideDue, true);
  assert.equal(operationsForDay(now, [], undefined).socialPosts, null);
  assert.equal(operationsForDay(new Date('2027-03-17T04:00:00Z'), [], []).newGuideDue, false);
});
