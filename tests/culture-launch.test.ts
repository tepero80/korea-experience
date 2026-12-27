import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { debutLink } from '../lib/debut-campaign';
import { TOOL_PREVIEWS } from '../lib/tool-preview';
import { releasePages } from '../scripts/growth/publication';
import { OFFICIAL_PROFILES } from '../lib/constants';

test('the stage pass QR points to one verified destination, with no personal fields', () => {
  const dest = new URL(debutLink('direct'));
  const rules = readFileSync('public/_redirects', 'utf8').split(/\r?\n/);
  assert.equal(dest.origin + dest.pathname, 'https://koreaexperience.com/tools/kpop-stage-name');
  assert.deepEqual(
    rules.filter((line) => line.startsWith('/debut ')),
    ['/debut ' + dest.pathname + dest.search + ' 302'],
  );
  assert.equal(
    OFFICIAL_PROFILES.find((p) => p.name === 'YouTube')?.href,
    'https://www.youtube.com/@koreaexperiencecom',
  );
});

test('every promoted activity has its own canonical card and release check', () => {
  const slugs = [
    'kpop-stage-name',
    'korean-name',
    'korean-food-quiz',
    'korean-city-quiz',
    'korean-typing-test',
    'convenience-store-meals',
  ];
  for (const slug of slugs) {
    const route = '/tools/' + slug;
    assert.equal(TOOL_PREVIEWS.filter((t) => t.slug === slug && t.href === route).length, 1, slug);
    assert.ok(releasePages.includes(route), slug);
  }
  assert.ok(!releasePages.includes('/tools/korean-beauty-quiz'));
  assert.ok(!releasePages.includes('/tools/medical-cost-estimator'));
});
