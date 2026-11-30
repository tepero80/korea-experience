import assert from 'node:assert/strict';
import test from 'node:test';
import { LANGUAGES, TRANSLATED_LOCALES, localePath, isLocalizedLocale } from '../lib/i18n';
import { getDestinations } from '../lib/destinations';
import { LOCALIZATION_COHORT, HOME_GUIDE_SLUGS } from '../lib/localization-cohort';
import { getLocalizedLink, getPublishedAlternates, isGuideTranslationApproved, LOCALIZED_REGIONS } from '../lib/localized-content';

test('public language paths keep English URLs and distinguish both Chinese scripts', () => {
  assert.deepEqual(TRANSLATED_LOCALES, ['ko', 'ja', 'zh-hans', 'zh-hant', 'vi', 'id', 'th']);
  assert.equal(localePath('en', '/blog/first-guide'), '/blog/first-guide');
  assert.equal(localePath('ko', '/'), '/ko');
  assert.equal(localePath('zh-hant', '/blog/first-guide'), '/zh-hant/blog/first-guide');
  assert.equal(LANGUAGES['zh-hans'].tag, 'zh-Hans');
  assert.equal(LANGUAGES['zh-hant'].tag, 'zh-Hant');
  assert.equal(isLocalizedLocale('es'), false);
});

test('the 100-guide cohort has valid home, destination or recent publication evidence', () => {
  assert.equal(LOCALIZATION_COHORT.length, 100);
  assert.equal(new Set(LOCALIZATION_COHORT.map((guide) => guide.slug)).size, 100);
  assert.equal(HOME_GUIDE_SLUGS.length, 13);
  assert.deepEqual(LOCALIZATION_COHORT.slice(0, 13).map((guide) => guide.slug), HOME_GUIDE_SLUGS);
  const localizedRegions = new Set<string>(LOCALIZED_REGIONS);
  const destinations = new Map(getDestinations().map(({ id, posts }) => [id, new Set(posts.map(({ slug }) => slug))]));
  for (const guide of LOCALIZATION_COHORT.slice(13)) {
    if (guide.scope === 'destination') {
      assert.ok(guide.destinationIds?.length, guide.slug);
      for (const region of guide.destinationIds) {
        assert.ok(localizedRegions.has(region) && destinations.get(region)?.has(guide.slug), `${guide.slug} / ${region}`);
      }
      continue;
    }
    assert.equal(guide.scope, 'october-and-later', guide.slug);
    assert.ok(guide.firstPublicKst && guide.firstPublicKst >= '2026-10-01', guide.slug);
    assert.match(guide.releaseCommit ?? '', /^[a-f0-9]{7,40}$/, guide.slug);
  }
});

test('an outdated or unreviewed translation has no public language alternate', () => {
  const reviewed = { sourceDigest: 'abc', translationDigest: 'def' };
  assert.equal(isGuideTranslationApproved({ ...reviewed, status: 'draft' }, reviewed), false);
  assert.equal(isGuideTranslationApproved({ ...reviewed, status: 'approved', sourceDigest: 'old' }, reviewed), false);
  assert.equal(isGuideTranslationApproved({ ...reviewed, status: 'approved', translationDigest: 'old' }, reviewed), false);
  assert.equal(isGuideTranslationApproved({ ...reviewed, status: 'approved' }, reviewed), true);
  assert.deepEqual(getPublishedAlternates('/blog/outside-the-translation-cohort'), {});
  assert.deepEqual(getLocalizedLink('ja', '/community'), { href: '/community', englishFallback: true });
});
