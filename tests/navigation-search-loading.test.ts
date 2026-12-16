import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { findGuideMatches, loadGuideIndex } from '../lib/guide-search';

test('search can retry a stalled source request and a stalled translation body', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let sourceLoads = 0;
  let translationLoads = 0;
  let stalled: AbortSignal | null | undefined;
  t.mock.method(globalThis, 'fetch', async (path: string, options?: RequestInit) => {
    if (path === '/search-index.json') {
      if (++sourceLoads === 1) {
        stalled = options?.signal;
        return new Promise<Response>(() => {});
      }
      return Response.json([
        { slug: 'bus', title: 'Airport bus', excerpt: '', category: 'Travel' },
      ]);
    }
    assert.equal(path, '/search-index-ja.json');
    if (++translationLoads === 1) {
      stalled = options?.signal;
      return new Response(new ReadableStream());
    }
    return Response.json([{ slug: 'bus', title: '空港バス', excerpt: '' }]);
  });

  for (const locale of ['en', 'ja'] as const) {
    const result = loadGuideIndex(locale).then(
      () => 'ready',
      () => 'failed',
    );
    await setImmediate(); // Let headers arrive and the body reader start before advancing time.
    t.mock.timers.tick(10_000);
    assert.equal(stalled?.aborted, true, locale);
    assert.equal(await Promise.race([result, setImmediate('pending')]), 'failed', locale);
    const index = await loadGuideIndex(locale);
    assert.equal(
      findGuideMatches(index, 'bus')[0]?.title,
      locale === 'en' ? 'Airport bus' : '空港バス',
    );
  }
  assert.equal(sourceLoads, 2);
  assert.equal(translationLoads, 2);
});
