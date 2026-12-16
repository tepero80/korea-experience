import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyCoverage } from '../scripts/growth/coverage';

const host = 'https://koreaexperience.com';
const paths = ['/', '/blog/trip', '/ja/blog/trip', '/ko/blog/trip', '/blog/other'];
const evidence = {
  property: 'sc-domain:koreaexperience.com',
  scope: 'submitted',
  asOf: '2026-12-11',
  groups: {
    indexed: { total: 1, examples: { [host + '/']: '2026-12-05' } },
    discovered: { total: 3, examples: { [host + '/ja/blog/trip']: 'N/A' } },
    crawled: { total: 1, examples: { [host + '/blog/trip']: '2026-12-03' } },
  },
};

test('coverage joins only observed Google examples to current canonical URLs', () => {
  const result = classifyCoverage(paths, evidence);
  assert.equal(result.submittedUrls, 5);
  assert.equal(result.indexedSubmittedUrls, 1);
  assert.equal(result.byLocale.ja.discovered, 1);
  assert.equal(result.byLocale.en.crawled, 1);
  assert.equal(result.byLocale.ko.unknown, 1);
  assert.equal(result.rows.find((row) => row.path === '/ja/blog/trip')?.lastCrawl, null);
  assert.equal(result.rows.find((row) => row.path === '/blog/trip')?.lastCrawl, '2026-12-03');
  assert.equal(result.byLocale.en.unknown, 1);
  assert.equal(classifyCoverage(paths).indexedSubmittedUrls, null);
  assert.throws(() => classifyCoverage(paths, { ...evidence, property: 'sc-domain:wrong.org' }));
  assert.throws(() =>
    classifyCoverage(paths, {
      ...evidence,
      groups: { ...evidence.groups, crawled: evidence.groups.indexed },
    }),
  );
});
