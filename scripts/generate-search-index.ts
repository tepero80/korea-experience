import fs from 'node:fs';
import { TRANSLATED_LOCALES } from '../lib/i18n';
import { getLocalizedGuides, isLocalizationPreview } from '../lib/localized-content';
import { getAllPosts, getPostBySlug } from '../lib/posts';
const posts = getAllPosts();
const catalog = posts.map(({ id, slug, title, category, reviewed, indexable }) => ({
  id,
  slug,
  title,
  category,
  reviewed,
  indexable,
}));
fs.writeFileSync('public/content-catalog.json', JSON.stringify(catalog));
fs.writeFileSync('data/content-ids.json', JSON.stringify(catalog.map((p) => p.id)));
fs.writeFileSync(
  'public/search-index.json',
  JSON.stringify(
    posts.map((p) => ({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      category: p.category,
      reviewed: p.reviewed,
      content: getPostBySlug(p.slug)!
        .content.replace(/<[^>]+>/g, ' ')
        .replace(/[#*_`]/g, '')
        .replace(/\s+/g, ' ')
        .slice(0, 900),
    })),
  ),
);
for (const locale of TRANSLATED_LOCALES) {
  // Preview builds can render drafts. Never write their text to a public JSON file.
  const approved = isLocalizationPreview() ? [] : getLocalizedGuides(locale);
  const entries = approved.map(({ slug, title, excerpt }) => ({ slug, title, excerpt }));
  fs.writeFileSync(`public/search-index-${locale}.json`, JSON.stringify(entries));
}
console.log('Search and public catalog: ' + posts.length + ' guides.');
