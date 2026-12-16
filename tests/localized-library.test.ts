import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import Category from '../app/(english)/blog/category/[slug]/page';
import { areaNames, libraryCopy } from '../data/localization/library';
import { getDestinations } from '../lib/destinations';
import { getGuideDirectory } from '../lib/guide-directory';
import { localePath } from '../lib/i18n';
import { getLocalizationLocales, getLocalizedGuides } from '../lib/localized-content';
import { getAllPosts } from '../lib/posts';
import { TRAVEL_CATEGORIES } from '../lib/taxonomy';

function entries(directory: ReturnType<typeof getGuideDirectory>) {
  return [
    ...directory.featured,
    ...directory.translated,
    ...directory.english,
    ...directory.archive,
  ];
}

test('every edition lists each public ID once, using approved titles and same-story English links', () => {
  const posts = getAllPosts();
  for (const locale of getLocalizationLocales()) {
    const directory = getGuideDirectory(locale);
    const guides = entries(directory);
    const byId = new Map(guides.map((guide) => [guide.id, guide]));
    assert.equal(directory.total, posts.length);
    assert.equal(guides.length, posts.length);
    assert.equal(byId.size, posts.length);
    const translations = new Map(getLocalizedGuides(locale).map((guide) => [guide.post.id, guide]));
    for (const post of posts) {
      const guide = byId.get(post.id);
      assert.ok(guide, post.slug);
      const translation = translations.get(post.id);
      const source = `/blog/${post.slug}`;
      assert.equal(guide.title, translation?.title ?? post.title);
      assert.equal(guide.englishFallback, !translation);
      assert.equal(
        guide.href,
        translation ? localePath(locale, source) : `${source}?lang=${locale}`,
      );
    }
    assert.deepEqual(
      directory.archive.map((guide) => guide.id),
      posts.filter((post) => !post.reviewed && !translations.has(post.id)).map((post) => post.id),
    );
    for (const { area } of getDestinations()) assert.ok(areaNames[area][locale]);
  }
});

test('each topic matches the rendered English collection, including older guides and sparse translations', async () => {
  for (const { slug } of TRAVEL_CATEGORIES) {
    const english = renderToStaticMarkup(await Category({ params: Promise.resolve({ slug }) }));
    const published = [...english.matchAll(/href="\/blog\/([a-z0-9-]+)"/g)]
      .map((match) => match[1])
      .sort();
    for (const locale of getLocalizationLocales()) {
      assert.ok(libraryCopy(locale)(slug).trim());
      const directory = getGuideDirectory(locale, slug);
      const slugs = entries(directory).map((guide) => guide.href.split('/blog/')[1].split('?')[0]);
      assert.deepEqual(slugs.sort(), published, `${locale}/${slug}`);
      assert.equal(directory.featured.length, 3);
      for (const card of directory.featured) {
        assert.equal(card.photo.credit.kind, 'photograph');
        assert.ok(card.photo.credit.sourceUrl);
        assert.ok(card.photo.credit.licenseUrl);
      }
    }
  }
});
