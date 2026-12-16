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
    return init.method === 'DELETE' ? removal.promise : new Response(null, { status: 401 });
  });
  const remove = syncAccountSave('guide:old', 'DELETE');
  const undo = syncAccountSave('guide:old', 'PUT');
  assert.deepEqual(sent, ['DELETE /api/saved/guide%3Aold']);
  removal.resolve(new Response(null, { status: 200 }));
  assert.equal(await remove, 'confirmed');
  assert.equal(await undo, 'guest');
  assert.deepEqual(sent, ['DELETE /api/saved/guide%3Aold', 'PUT /api/saved/guide%3Aold']);
});
