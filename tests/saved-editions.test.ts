import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSaved, SAVED_KEY, syncAccountSave, writeSaved } from '../lib/saved';

test('a browser edit after 301 saves preserves the last entry', (t) => {
  const initial = Array.from({ length: 301 }, (_, i) => ({
    id: `guide:g-${i}`,
    slug: `g-${i}`,
    title: `Guide ${i}`,
    category: 'Travel',
    savedAt: '2026-01-01',
  }));
  let value = JSON.stringify(initial);
  const browser = new EventTarget();
  const storage = {
    getItem(key: string) {
      assert.equal(key, SAVED_KEY);
      return value;
    },
    setItem(key: string, next: string) {
      assert.equal(key, SAVED_KEY);
      value = next;
    },
  };
  for (const [key, mock] of Object.entries({ window: browser, localStorage: storage })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value: mock });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  const all = readSaved();
  assert.ok(all);
  writeSaved(all.slice(1));
  const remaining = readSaved();
  assert.equal(remaining?.length, 300);
  assert.deepEqual(remaining, initial.slice(1));
});

test('an account removal finishes before Undo, even when the response is delayed', async (t) => {
  const sent: string[] = [];
  const removal = Promise.withResolvers<Response>();
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    sent.push(`${init.method} ${url}`);
    if (init.method === 'PUT')
      assert.equal(new Headers(init.headers).get('X-Saved-Session'), 'test-session');
    return init.method === 'DELETE' ? removal.promise : new Response(null, { status: 401 });
  });
  const remove = syncAccountSave('guide:old', 'DELETE');
  const undo = syncAccountSave('guide:old', 'PUT');
  assert.deepEqual(sent, ['DELETE /api/saved/guide%3Aold']);
  removal.resolve(
    Response.json({ ok: true, removed: true }, { headers: { 'X-Saved-Session': 'test-session' } }),
  );
  assert.equal((await remove).result, 'confirmed');
  assert.equal((await undo).result, 'guest');
  assert.deepEqual(sent, ['DELETE /api/saved/guide%3Aold', 'PUT /api/saved/guide%3Aold']);
});

test('Undo sends no account PUT when the browser has no proof of a removed row', async (t) => {
  const sent: string[] = [];
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    sent.push(String(init.method));
    return Response.json(
      { ok: true, removed: false },
      { headers: { 'X-Saved-Session': 'session-fixture' } },
    );
  });
  const receipt = syncAccountSave('guide:guest', 'DELETE');
  assert.equal((await receipt).result, 'local');
  assert.equal((await syncAccountSave('guide:guest', 'PUT', { undo: receipt })).result, 'local');
  assert.equal(
    (await syncAccountSave('guide:unknown', 'DELETE', { session: null })).result,
    'unconfirmed',
  );
  assert.deepEqual(sent, ['DELETE']);
});

test('a stalled mutation releases its queue, never replays an unconfirmed Undo and permits a fresh save', async (t) => {
  const controller = new AbortController();
  const sent: string[] = [];
  t.mock.method(AbortSignal, 'timeout', (ms: number) => {
    assert.ok(ms > 0 && ms <= 10_000);
    return controller.signal;
  });
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    sent.push(String(init.method));
    if (sent.length === 1)
      return new Promise<Response>((_, reject) => {
        init.signal!.addEventListener('abort', () => reject(init.signal!.reason), { once: true });
      });
    return Response.json({ ok: true }, { headers: { 'X-Saved-Session': 'next-session' } });
  });
  const remove = syncAccountSave('guide:stalled', 'DELETE', { session: 'original-session' });
  const undo = syncAccountSave('guide:stalled', 'PUT', { undo: remove });
  controller.abort();
  assert.equal((await remove).result, 'unconfirmed');
  assert.equal((await undo).result, 'local');
  assert.deepEqual(sent, ['DELETE']);
  assert.equal((await syncAccountSave('guide:stalled', 'PUT')).result, 'confirmed');
  assert.deepEqual(sent, ['DELETE', 'PUT']);
});
