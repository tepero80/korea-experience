import test from 'node:test';
import assert from 'node:assert/strict';
import { addCheckpoint, checkCadence, notifyIndexNow } from '../scripts/growth/publication';

const guide = { id: 'a', route: '/blog/first', type: 'new' as const };
const revision = { commit: 'a'.repeat(40), verifiedAt: '2026-12-17T23:00:00.000Z' };

test('one new English article per Korean day, with idempotent release evidence', () => {
  const day = '2026-12-18';
  checkCadence(day, [guide], []);
  checkCadence(day, [guide], [{ day, guides: [guide] }]);
  assert.throws(() => checkCadence(day, [{ ...guide, id: 'b' }], [{ day, guides: [guide] }]));
  assert.throws(() => checkCadence(day, [guide, { ...guide, id: 'b' }], []));
  const fixes = Array.from({ length: 5 }, (_, n) => ({
    ...guide,
    type: 'update' as const,
    id: String(n),
  }));
  checkCadence(day, fixes, []);
  assert.throws(() =>
    checkCadence('2026-12-20', [{ ...guide, type: 'update' }], [{ day, guides: fixes }]),
  );
  checkCadence('2026-12-21', [{ ...guide, type: 'update' }], [{ day, guides: fixes }]);
});

test('checkpoints preserve original release and record update dates only once', () => {
  const first = addCheckpoint(undefined, guide, revision);
  assert.deepEqual(first.checksDue, ['2026-12-25', '2027-01-01', '2027-01-15']);
  assert.deepEqual(addCheckpoint(first, guide, revision), first);
  const change = { ...guide, type: 'update' as const };
  const next = { commit: 'b'.repeat(40), verifiedAt: '2027-01-06T17:00:00.000Z' };
  const updated = addCheckpoint(first, change, next);
  assert.equal(updated.releaseCommit, revision.commit);
  assert.equal(updated.checksDue.at(-1), '2027-02-04');
  assert.deepEqual(updated.substantiveUpdates, [next]);
  assert.deepEqual(addCheckpoint(updated, change, next), updated);
  assert.equal(addCheckpoint(undefined, change, next).releaseCommit, undefined);
});

test('IndexNow validates hosted proof and notifies only approved canonical paths', async () => {
  const key = 'abcde123456';
  const posts: unknown[] = [];
  const transport: typeof fetch = async (url, options) => {
    if (!options?.body) {
      assert.equal(String(url), 'https://koreaexperience.com/indexnow.txt');
      return new Response(key);
    }
    assert.equal(String(url), 'https://api.indexnow.org/indexnow');
    posts.push(JSON.parse(String(options.body)));
    return new Response('', { status: 202 });
  };
  assert.equal(await notifyIndexNow([guide.route, guide.route, '/tools/leave-by'], key, transport), 202);
  assert.deepEqual(posts, [
    {
      host: 'koreaexperience.com',
      key,
      keyLocation: 'https://koreaexperience.com/indexnow.txt',
      urlList: ['https://koreaexperience.com/blog/first', 'https://koreaexperience.com/tools/leave-by'],
    },
  ]);
  for (const bad of [
    '/tools/leave-by?time=1200',
    '/tools/leave-by#last-ride',
    '/tools/itinerary',
    '//elsewhere.com/a',
    '/community/share',
    '/blog/a?email=1',
    '/blog/../api/me',
  ]) {
    await assert.rejects(notifyIndexNow([bad], key, transport));
  }
  await assert.rejects(notifyIndexNow([guide.route], key, async () => new Response('wrong')));
  await assert.rejects(
    notifyIndexNow([guide.route], key, async (_, o) =>
      o?.body ? new Response('', { status: 429 }) : new Response(key),
    ),
  );
  assert.equal(posts.length, 1);
});
