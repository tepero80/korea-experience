import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5';
import { LANGUAGES, TRANSLATED_LOCALES, localePath } from '../lib/i18n';
import { SITE_CONFIG } from '../lib/constants';
import {
  getLocalizedGuides,
  isLocalizationPreview,
  getLocalizationExportPaths,
  getPublishedAlternates,
  getPublishedLocalizedPaths,
  localizationEnglishPaths,
} from '../lib/localized-content';

function readMetadata(file: string) {
  const result = {
    lang: '',
    canonical: '',
    robots: '',
    googlebot: '',
    links: new Set<string>(),
    languages: {} as Record<string, string>,
  };
  function visit(node: Tree.Node) {
    if ('tagName' in node) {
      const attrs = Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]));
      if (node.tagName === 'html') result.lang = attrs.lang;
      if (node.tagName === 'a' && attrs.href) result.links.add(attrs.href);
      if (node.tagName === 'link' && attrs.rel === 'canonical')
        result.canonical = new URL(attrs.href).href;
      if (node.tagName === 'link' && attrs.rel === 'alternate' && attrs.hreflang) {
        result.languages[attrs.hreflang] = new URL(attrs.href).href;
      }
      if (node.tagName === 'meta' && attrs.name === 'robots') result.robots = attrs.content;
      if (node.tagName === 'meta' && attrs.name === 'googlebot') result.googlebot = attrs.content;
    }
    if ('childNodes' in node) node.childNodes.forEach(visit);
  }
  visit(parse(fs.readFileSync(file, 'utf8')));
  return result;
}

// Public search assets may contain only the currently approved titles and summaries.
for (const locale of TRANSLATED_LOCALES) {
  const entries = JSON.parse(fs.readFileSync('out/search-index-' + locale + '.json', 'utf8'));
  const expected = isLocalizationPreview()
    ? []
    : getLocalizedGuides(locale).map(({ slug, title, excerpt }) => ({ slug, title, excerpt }));
  assert.deepEqual(entries, expected, 'Unexpected public search entries for ' + locale);
}

const targets = getLocalizationExportPaths();
const sitemap = fs.readFileSync('out/sitemap.xml', 'utf8');
const published = getPublishedLocalizedPaths();
const localePattern = new RegExp(`^/(?:${TRANSLATED_LOCALES.join('|')})(?:/|$)`);
const sitemapPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(([, url]) => (url.startsWith(SITE_CONFIG.url) ? url.slice(SITE_CONFIG.url.length) : ''))
  .filter((path) => localePattern.test(path));
assert.deepEqual(
  sitemapPaths.sort(),
  published.sort(),
  'Localized sitemap paths differ from the release manifest',
);

const exported = TRANSLATED_LOCALES.flatMap((locale) => {
  const pages = fs.existsSync(`out/${locale}.html`) ? [`/${locale}`] : [];
  const directory = `out/${locale}`;
  if (fs.existsSync(directory)) {
    assert.ok(targets.length, `Unreleased locale directory: ${locale}`);
    for (const item of fs.readdirSync(directory, { recursive: true, encoding: 'utf8' })) {
      if (item.endsWith('.html')) pages.push(`/${locale}/${item.slice(0, -5).replace(/\\/g, '/')}`);
    }
  }
  return pages;
});
assert.deepEqual(
  exported.sort(),
  targets.map(({ locale, sitePath }) => localePath(locale, sitePath)).sort(),
  'Localized HTML paths differ from the release manifest',
);

function expectedAlternates(sitePath: string) {
  return Object.fromEntries(
    Object.entries(getPublishedAlternates(sitePath)).map(([tag, path]) => [
      tag,
      SITE_CONFIG.url + path,
    ]),
  );
}

for (const { locale, sitePath, indexable } of targets) {
  const href = localePath(locale, sitePath);
  const info = readMetadata(`out${href}.html`);
  assert.equal(info.lang, LANGUAGES[locale].tag, href);
  assert.equal(info.canonical, SITE_CONFIG.url + href, href);
  if (sitePath === '/' && indexable) {
    for (const path of published.filter((path) => path.startsWith(href + '/blog/')))
      assert.ok(info.links.has(path), 'Missing crawlable directory link ' + path);
  }
  assert.equal(
    info.robots
      .split(',')
      .map((item) => item.trim())
      .includes('noindex'),
    !indexable,
    href,
  );
  if (sitePath.startsWith('/blog/'))
    assert.equal(info.googlebot.split(/,\s*/).includes('max-image-preview:large'), indexable, href);
  assert.deepEqual(info.languages, indexable ? expectedAlternates(sitePath) : {}, href);
}

for (const sitePath of localizationEnglishPaths) {
  const file = sitePath === '/' ? 'out/index.html' : `out${sitePath}.html`;
  const alternates = expectedAlternates(sitePath);
  if (!fs.existsSync(file) && !Object.keys(alternates).length) continue;
  assert.deepEqual(readMetadata(file).languages, alternates, sitePath);
}
console.log(
  `Verified ${targets.length} localized HTML pages; ${published.length} are public in the sitemap.`,
);
