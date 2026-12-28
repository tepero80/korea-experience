import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  readerCases,
  ciMode,
  treeDigest,
  reusable,
  publishedChanges,
  verificationSteps,
} from '../scripts/quality/selection.mjs';

const guide = 'winter-night-route';
const scope = { mode: 'content', slugs: [guide], social: false, base: 'a'.repeat(40) };
const input = {
  catalog: [{ slug: guide }, { slug: 'another' }],
  links: { ['/blog/' + guide]: ['/blog', '/ko/blog', '/blog/another', '/blog'] },
  specimens: {
    'another.spec.ts': "await page.goto('/blog/another');",
    'winter.spec.ts': "const route='/blog/winter-night-route'",
  },
};

test('a guide only selects its direct entry points and authored regression tests', () => {
  const result = readerCases(scope, input);
  assert.deepEqual(result.guides, [guide]);
  assert.deepEqual(result.surfaces, ['/blog', '/blog/another', '/ko/blog']);
  assert(result.specs.includes('affected-guides.spec.ts'));
  assert(result.specs.includes('winter.spec.ts'));
  assert(!result.specs.includes('another.spec.ts'));
  assert(!result.specs.includes('traveler.spec.ts'));
  assert(readerCases({ ...scope, social: true }, input).surfaces.includes('/instagram'));
});

test('no quiet skips for missing output or publication, no double testing changed consumers', () => {
  assert.throws(() => readerCases(scope, { ...input, links: null }));
  assert.throws(() => readerCases(scope, { ...input, catalog: [] }));
  const both = readerCases({ ...scope, slugs: [guide, 'another'] }, input);
  assert.deepEqual(both.surfaces, ['/blog', '/ko/blog']);
  assert.throws(() => readerCases({ ...scope, slugs: ['../unsafe'] }, input));
  assert.throws(() =>
    readerCases({ ...scope, slugs: ['../unsafe'] }, { ...input, catalog: [{ slug: '../unsafe' }] }),
  );
});

test('an incomplete preceding push cannot be hidden behind a later small change', () => {
  assert.equal(ciMode('workflow_dispatch', 'full', 'docs', true), 'full');
  assert.equal(ciMode('workflow_dispatch', 'performance', 'docs', true), 'performance');
  for (const mode of ['content', 'play', 'draft', 'worker', 'social', 'docs', 'none']) {
    assert.equal(ciMode('push', '', mode, false), 'full');
    assert.equal(ciMode('push', '', mode, true), mode);
    assert.equal(ciMode('pull_request', '', mode, true), mode);
  }
  assert.equal(ciMode('push', '', 'unexpected', true), 'full');
  assert.equal(ciMode('push', '', 'full', true), 'full');
});

test('a shared body link does not re-open every legacy article', () => {
  const links = {
    ['/blog/' + guide]: [
      '/blog/post-b',
      '/blog/post-a',
      '/ko/blog/post-b',
      '/blog/category/planning',
      '/tools/itinerary',
    ],
  };
  const cases = readerCases(scope, { ...input, links });
  assert.deepEqual(cases.surfaces, [
    '/blog/category/planning',
    '/blog/post-a',
    '/ko/blog/post-b',
    '/tools/itinerary',
  ]);
});

test('mixed changes keep account fixtures and the changed guide, skipping withdrawn routes', () => {
  assert.deepEqual(publishedChanges([guide, 'withdrawn'], input.catalog), [guide]);
  assert.deepEqual(verificationSteps('full', true), { worker: true, account: true });
  assert.deepEqual(verificationSteps('worker', true), { worker: true, account: true });
  assert.deepEqual(verificationSteps('content', true), { worker: true, account: false });
  assert.deepEqual(verificationSteps('content', false), { worker: false, account: false });
});

test('reuse only passes for identical sources, export, selection, browser evidence and tool version', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ke-evidence-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'proof');
  fs.writeFileSync(file, '123');
  const digest = treeDigest(root);
  const stamp = {
    input: 'source',
    mode: 'content',
    base: scope.base,
    exportHash: 'export',
    evidence: digest,
  };
  assert.equal(reusable(undefined, stamp), false);
  const withoutExport = {
    ...stamp,
    get exportHash(): string {
      throw Error('Read unnecessary export');
    },
  };
  assert.equal(reusable({ ...stamp, ok: true, base: 'different' }, withoutExport), false);
  assert.equal(reusable({ ...stamp, ok: true, input: 'different' }, withoutExport), false);
  assert.equal(reusable({ ...stamp, ok: false }, stamp), false);
  assert.equal(reusable({ ...stamp, ok: true }, stamp), true);
  for (const key of Object.keys(stamp))
    assert.equal(reusable({ ...stamp, ok: true }, { ...stamp, [key]: 'different' }), false, key);
  fs.writeFileSync(file, '321');
  assert.notEqual(digest, treeDigest(root));
  fs.rmSync(file);
  assert.notEqual(digest, treeDigest(root));
});
