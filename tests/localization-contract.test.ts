import assert from 'node:assert/strict';
import test from 'node:test';
import { LANGUAGES, TRANSLATED_LOCALES, localePath, isLocalizedLocale } from '../lib/i18n';
import { getDestinations } from '../lib/destinations';
import { LOCALIZATION_COHORT, HOME_GUIDE_SLUGS } from '../lib/localization-cohort';
import { editionLink, editionSwitch, interfaceLocale, sitePathFor } from '../lib/edition-routes';
import { passShareUrl } from '../lib/tool-share';
import {
  getEditionRoutes,
  getLocalizedLink,
  getPublishedAlternates,
  isGuideTranslationApproved,
  isLocalizationPreview,
  LOCALIZED_REGIONS,
} from '../lib/localized-content';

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
  assert.deepEqual(
    LOCALIZATION_COHORT.slice(0, 13).map((guide) => guide.slug),
    HOME_GUIDE_SLUGS,
  );
  const localizedRegions = new Set<string>(LOCALIZED_REGIONS);
  const destinations = new Map(
    getDestinations().map(({ id, posts }) => [id, new Set(posts.map(({ slug }) => slug))]),
  );
  for (const guide of LOCALIZATION_COHORT.slice(13)) {
    if (guide.scope === 'destination') {
      assert.ok(guide.destinationIds?.length, guide.slug);
      for (const region of guide.destinationIds) {
        assert.ok(
          localizedRegions.has(region) && destinations.get(region)?.has(guide.slug),
          `${guide.slug} / ${region}`,
        );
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
  assert.equal(
    isGuideTranslationApproved({ ...reviewed, status: 'approved', sourceDigest: 'old' }, reviewed),
    false,
  );
  assert.equal(
    isGuideTranslationApproved(
      { ...reviewed, status: 'approved', translationDigest: 'old' },
      reviewed,
    ),
    false,
  );
  assert.equal(isGuideTranslationApproved({ ...reviewed, status: 'approved' }, reviewed), true);
  assert.deepEqual(getPublishedAlternates('/blog/outside-the-translation-cohort'), {});
  assert.deepEqual(getLocalizedLink('ja', '/community'), {
    href: '/community',
    englishFallback: true,
  });
});

test('edition links keep the selected interface on English-only stories and never invent an alternate', () => {
  const slug = '/blog/dadaepo-beach-from-busan-metro';
  for (const locale of TRANSLATED_LOCALES) {
    assert.deepEqual(getLocalizedLink(locale, slug), {
      href: slug + '?lang=' + locale,
      englishFallback: true,
    });
    assert.deepEqual(getLocalizedLink(locale, '/community/account'), {
      href: '/community/account',
      englishFallback: true,
    });
    assert.deepEqual(getLocalizedLink(locale, 'https://example.com'), {
      href: 'https://example.com',
      englishFallback: false,
    });
  }
  assert.deepEqual(getPublishedAlternates(slug), {});
  assert.deepEqual(getPublishedAlternates('/saved'), {});
});

test('a switch offers actual translations of the current resource and a safe way back', () => {
  const routes = getEditionRoutes();
  const source = '/blog/first-trip-to-korea-planning-guide';
  assert.equal(sitePathFor('/zh-hans'), '/');
  assert.equal(sitePathFor('/zh-hant' + source), source);
  assert.equal(sitePathFor('/tools/transit-pass'), '/tools/transit-pass');
  for (const locale of routes.locales) {
    assert.equal(
      editionSwitch(routes, locale, source, '?lang=vi&returnTo=private', '#secret'),
      '/' + locale + source,
    );
    assert.equal(
      editionSwitch(routes, 'en', source, '?lang=vi&returnTo=private', '#secret'),
      source,
    );
    assert.equal(editionSwitch(routes, locale, '/', '', '#map-busan'), '/' + locale + '#map-busan');
    assert.equal(editionSwitch(routes, locale, '/', '', '#map-unknown'), '/' + locale);
    assert.equal(
      editionSwitch(routes, locale, '/destinations/busan'),
      '/' + locale + '/destinations/busan',
    );
    assert.equal(
      editionSwitch(routes, locale, '/destinations/daegu'),
      '/destinations/daegu?lang=' + locale,
    );
    assert.equal(editionSwitch(routes, locale, '/blog/page/2'), '/blog/page/2?lang=' + locale);
    assert.equal(editionSwitch(routes, 'en', '/blog/page/2', '?lang=' + locale), '/blog/page/2');
  }
  const subset = { locales: ['ko', 'ja'], common: ['/saved'], extra: { ko: [source] } } as const;
  assert.equal(
    editionSwitch(subset, 'ko', '/saved', '?email=private', '#account'),
    '/ko/saved#account',
  );
  assert.equal(editionSwitch(subset, 'ja', source), source + '?lang=ja');
  assert.equal(editionSwitch(subset, 'ko', source), '/ko' + source);
  assert.equal(editionSwitch(subset, 'en', '/saved', '', '#account'), '/saved#account');
  assert.deepEqual(editionLink(subset, 'ko', '/saved#account'), {
    href: '/ko/saved#account',
    englishFallback: false,
  });
  for (const href of ['#stay', 'mailto:test@example.com', '//example.org/info', 'tel:123']) {
    assert.deepEqual(editionLink(subset, 'ko', href), { href, englishFallback: false });
  }
});

test('only an unambiguous supported interface language and valid public tool fields survive', () => {
  const routes = getEditionRoutes();
  for (const invalid of [
    '?lang=en',
    '?lang=fr',
    '?lang=ko&lang=ko',
    '?lang=ko&lang=th',
    '?lang=ko%2f..',
    '?returnTo=/ko',
  ]) {
    assert.equal(interfaceLocale(routes, 'en', invalid), 'en');
  }
  assert.equal(interfaceLocale(routes, 'en', '?lang=ko&debug=no'), 'ko');
  assert.equal(interfaceLocale(routes, 'th', '?lang=ko'), 'th');
  assert.equal(interfaceLocale({ locales: [], common: [], extra: {} }, 'en', '?lang=ko'), 'en');
  const share = new URL(
    passShareUrl({ days: 3, journeys: 13, averageFare: 1550, needsCard: true, uncoveredCost: 0 }),
  );
  const unsafe = share.search + '&lang=th&returnTo=private&email=private&utm_source=private';
  assert.equal(
    editionSwitch(routes, 'ko', share.pathname, unsafe, '#private'),
    '/ko' + share.pathname + share.search,
  );
  assert.equal(editionSwitch(routes, 'en', share.pathname, unsafe), share.pathname + share.search);
  assert.equal(editionSwitch(routes, 'ko', share.pathname, '?v=1&days=3'), '/ko' + share.pathname);
  assert.equal(
    editionSwitch(routes, 'ko', '/tools/itinerary', '?token=private'),
    '/ko/tools/itinerary',
  );
  assert.equal(
    editionSwitch(routes, 'ja', '/blog/archive', unsafe, '#private'),
    '/blog/archive?lang=ja',
  );
});

test('the native directories have reciprocal alternates but the saved list stays out of search', () => {
  const routes = getEditionRoutes();
  for (const locale of TRANSLATED_LOCALES) {
    for (const path of [
      '/blog',
      '/tools',
      '/blog/category/plan-your-trip',
      '/blog/category/shopping-kbeauty',
    ]) {
      const url = localePath(locale, path);
      assert.equal(editionSwitch(routes, locale, path), url);
      if (isLocalizationPreview()) assert.deepEqual(getPublishedAlternates(path), {});
      else assert.equal(getPublishedAlternates(path)[LANGUAGES[locale].tag], url);
    }
    assert.equal(
      editionSwitch(routes, locale, '/saved', '?token=ignored', '#account'),
      '/' + locale + '/saved#account',
    );
  }
  assert.deepEqual(getPublishedAlternates('/saved'), {});
});

test('language links on the static recovery screen are ordinary edition entry points', () => {
  const routes = getEditionRoutes();
  for (const locale of routes.locales) {
    assert.equal(
      editionSwitch(routes, locale, '/community', '?token=private'),
      localePath(locale, '/'),
    );
  }
});

test('language changes preserve only a valid group on the debut quiz', () => {
  const routes = getEditionRoutes();
  const quiz = '/tools/kpop-stage-name';
  for (const hash of ['#crew=a', '#crew=eb', '#crew=abcd']) {
    assert.equal(editionSwitch(routes, 'ko', quiz, '?note=private', hash), quiz + '?lang=ko' + hash);
    assert.equal(editionSwitch(routes, 'en', quiz, '?lang=ko', hash), quiz + hash);
    assert.equal(editionSwitch(routes, 'en', '/tools/korean-name', '', hash), '/tools/korean-name');
  }
  for (const hash of ['#crew=ae', '#crew=aa', '#crew=abcde', '#crew=a&note=secret'])
    assert.equal(editionSwitch(routes, 'en', quiz, '', hash), quiz);
});
