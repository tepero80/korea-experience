import assert from 'node:assert/strict';
import test from 'node:test';
import { roundIds, outcome, pairIndex, comeback, readHistory, nextIds } from '../lib/play/round';
import { playLink } from '../lib/play/campaign';
test('all entrances get three consistent questions and three fresh recommendations', () => {
  for (let n = 1; n <= 30; n++) {
    const id = 'food-' + String(n).padStart(2, '0'),
      ids = roundIds(id),
      next = nextIds(id);
    assert.equal(ids[0], id);
    assert.equal(new Set(ids).size, 3);
    assert.equal(new Set(next).size, 3);
    assert.ok(next.every((x) => !ids.includes(x)));
    if (n <= 3) assert.ok(ids.every((x) => Number(x.slice(-2)) <= 3));
  }
  assert.deepEqual(roundIds('travel-30'), ['travel-30', 'travel-28', 'travel-29']);
  assert.equal(
    new URL(playLink('travel-30', 'friend', 'card')).searchParams.get('id'),
    'travel-30',
  );
});
test('shared match token is an aggregate with more than one possible answer path', () => {
  const profiles = new Map<number, number>();
  for (let i = 0; i < 27; i++) {
    const r = outcome([i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)], []);
    assert.ok(r.style >= 0 && r.style <= 5);
    profiles.set(r.style, (profiles.get(r.style) ?? 0) + 1);
  }
  assert.equal(profiles.size, 6);
  assert.ok([...profiles.values()].every((x) => x >= 2));
  assert.equal(outcome([1, 0, 1], [1, 2, 1]).score, 2);
  assert.equal(pairIndex(1, 4), pairIndex(4, 1));
  assert.equal(pairIndex(4, 4), 0);
});
test('devices keep a short bounded trail, without storing raw responses or names', () => {
  assert.deepEqual(readHistory('not JSON'), []);
  assert.deepEqual(readHistory('["stage-01","name-00","invalid","stage-01"]'), ['stage-01']);
  assert.equal(comeback('2026-12-30'), comeback('2026-12-30'));
  assert.notEqual(comeback('2026-12-30'), comeback('2026-12-31'));
});
