import { createHash } from 'node:crypto';
import { cache } from 'react';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import release from '../data/localization/release.json';
import { LANGUAGES, TRANSLATED_LOCALES, localePath, type Locale, type LocalizedLocale } from './i18n';
import { editionLink, type EditionRoutes } from './edition-routes';
import { placesFor } from './editorial';
import { HOME_GUIDE_SLUGS, LOCALIZATION_COHORT } from './localization-cohort';
import { getPostBySlug, type Post } from './posts';
import { TRAVEL_CATEGORIES } from './taxonomy';

export const LOCALIZED_REGIONS = [
  'seoul', 'busan', 'jeju', 'gyeongju', 'jeonju', 'sokcho', 'suwon', 'tongyeong', 'andong',
  'suncheon', 'yeosu', 'gwangju',
] as const;
export const LOCALIZED_TOOL_SLUGS = [
  'airport-transfer', 'transit-pass', 'trip-budget', 'itinerary', 'packing-checklist', 'rainy-day', 'trip-finder',
] as const;
export type LocalizedToolSlug = (typeof LOCALIZED_TOOL_SLUGS)[number];

const shellPaths = [
  '/', '/blog', '/tools', '/destinations',
  ...TRAVEL_CATEGORIES.map(({ slug }) => '/blog/category/' + slug),
  ...LOCALIZED_REGIONS.map((region) => '/destinations/' + region),
  ...LOCALIZED_TOOL_SLUGS.map((slug) => '/tools/' + slug),
];
const utilityPaths = ['/saved'];
const cohortSlugs = new Set(LOCALIZATION_COHORT.map((guide) => guide.slug));
export const localizationEnglishPaths = [...shellPaths, ...LOCALIZATION_COHORT.map(({ slug }) => `/blog/${slug}`)];

type ReviewDigests = { sourceDigest: string; translationDigest: string };

export type LocalizedGuide = ReviewDigests & {
  locale: LocalizedLocale;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  post: Post;
  status: 'draft' | 'approved';
};

export function isLocalizationPreview() {
  const preview = process.env.KE_LOCALIZATION_PREVIEW === '1';
  if (preview && process.env.CF_PAGES) throw Error('Draft localization preview is available only in local builds.');
  return preview;
}

export function getLocalizationLocales() {
  return release.published || isLocalizationPreview() ? TRANSLATED_LOCALES : [];
}

export function guideSourceDigest(post: Post) {
  return createHash('sha256').update(JSON.stringify({
    id: post.id,
    title: post.title,
    excerpt: post.excerpt,
    checkedAt: post.checkedAt,
    sources: post.editorial?.sources,
    places: placesFor(post.editorial?.placeIds ?? []),
    body: post.content.replace(/\r\n/g, '\n').trim(),
  })).digest('hex');
}

export function isGuideTranslationApproved(data: Partial<ReviewDigests> & { status?: unknown }, digests: ReviewDigests) {
  return data.status === 'approved' && data.sourceDigest === digests.sourceDigest &&
    data.translationDigest === digests.translationDigest;
}

const translations = new Map<string, LocalizedGuide | null>();

function readGuideTranslation(locale: LocalizedLocale, slug: string): LocalizedGuide | null {
  if (!cohortSlugs.has(slug)) return null;
  const key = `${locale}/${slug}`;
  const cached = translations.get(key);
  if (cached !== undefined && process.env.NODE_ENV !== 'development') return cached;
  const post = getPostBySlug(slug);
  const filename = path.join(process.cwd(), 'content', 'localized', locale, `${slug}.md`);
  if (!post?.indexable || !fs.existsSync(filename)) {
    translations.set(key, null);
    return null;
  }
  const { data, content } = matter(fs.readFileSync(filename, 'utf8'));
  if (!['draft', 'approved'].includes(data.status) || typeof data.title !== 'string' || !data.title.trim() ||
      typeof data.excerpt !== 'string' || !data.excerpt.trim() || !content.trim()) {
    throw Error(`Incomplete localization ${key}`);
  }
  const translation: LocalizedGuide = {
    locale, slug, post, status: data.status, title: data.title.trim(), excerpt: data.excerpt.trim(),
    body: content.trim(), sourceDigest: typeof data.sourceDigest === 'string' ? data.sourceDigest : '',
    translationDigest: typeof data.translationDigest === 'string' ? data.translationDigest : '',
  };
  translations.set(key, translation);
  return translation;
}

function reviewDigests(translation: LocalizedGuide): ReviewDigests {
  const { locale, slug, title, excerpt, body, post } = translation;
  return {
    sourceDigest: guideSourceDigest(post),
    translationDigest: createHash('sha256').update(JSON.stringify({
      locale, slug, title, excerpt, body: body.replace(/\r\n/g, '\n'),
    })).digest('hex'),
  };
}

export function getGuideReviewDigests(locale: LocalizedLocale, slug: string) {
  const translation = readGuideTranslation(locale, slug);
  return translation ? reviewDigests(translation) : null;
}

function hasCurrentApproval(translation: LocalizedGuide) {
  return isGuideTranslationApproved(translation, reviewDigests(translation));
}

export function verifyLocalizationReleaseHistory() {
  if (!release.published || !release.initialRollout) return;
  for (const locale of TRANSLATED_LOCALES) {
    for (const slug of HOME_GUIDE_SLUGS) {
      const guide = readGuideTranslation(locale, slug);
      if (!guide || !hasCurrentApproval(guide)) {
        throw Error(`Initial localization release requires current approval for ${locale}/${slug}.`);
      }
    }
  }
}

export function getLocalizedGuide(locale: LocalizedLocale, slug: string): LocalizedGuide | null {
  const preview = isLocalizationPreview();
  if (!release.published && !preview) return null;
  const translation = readGuideTranslation(locale, slug);
  return translation && (preview || hasCurrentApproval(translation)) ? translation : null;
}

export function getLocalizedGuides(locale: LocalizedLocale): LocalizedGuide[] {
  return LOCALIZATION_COHORT.flatMap(({ slug }) => {
    const guide = getLocalizedGuide(locale, slug);
    return guide ? [guide] : [];
  });
}

export function getPendingGuide(locale: LocalizedLocale, slug: string): Post | null {
  if (!release.published || isLocalizationPreview()) return null;
  const translation = readGuideTranslation(locale, slug);
  return translation?.status === 'approved' && !hasCurrentApproval(translation) ? translation.post : null;
}

export function getLocalizedGuideSlugs(locale: LocalizedLocale) {
  return LOCALIZATION_COHORT.map(({ slug }) => slug).filter((slug) =>
    getLocalizedGuide(locale, slug) || getPendingGuide(locale, slug));
}

function availableLocales(sitePath: string, publishOnly: boolean) {
  const available = publishOnly ? (release.published && !isLocalizationPreview() ? TRANSLATED_LOCALES : []) : getLocalizationLocales();
  const guide = /^\/blog\/([a-z0-9-]+)$/.exec(sitePath);
  return available.filter((locale) => {
    if (shellPaths.includes(sitePath)) return true;
    if (!guide) return false;
    const translation = publishOnly ? readGuideTranslation(locale, guide[1]) : getLocalizedGuide(locale, guide[1]);
    return Boolean(translation && (!publishOnly || hasCurrentApproval(translation)));
  });
}

export function getPublishedAlternates(sitePath: string): Record<string, string> {
  const locales = availableLocales(sitePath, true);
  if (locales.length === 0) return {};
  return Object.fromEntries([
    ['en', sitePath], ['x-default', sitePath],
    ...locales.map((locale) => [LANGUAGES[locale].tag, localePath(locale, sitePath)]),
  ]);
}

let cachedRoutes: EditionRoutes | undefined;

export const getEditionRoutes = cache(function getEditionRoutes(): EditionRoutes {
  if (cachedRoutes && process.env.NODE_ENV === 'production') return cachedRoutes;
  const locales = getLocalizationLocales();
  const common = locales.length ? [...utilityPaths] : [];
  const extra: Partial<Record<LocalizedLocale, string[]>> = {};
  for (const path of localizationEnglishPaths) {
    const approved = availableLocales(path, false);
    if (!approved.length) continue;
    if (approved.length === locales.length) common.push(path);
    else for (const locale of approved) (extra[locale] ??= []).push(path);
  }
  cachedRoutes = { locales, common, extra };
  return cachedRoutes;
});

export function getLocalizedLink(locale: Locale, href: string) {
  if (locale === 'en' || !href.startsWith('/') || href.startsWith('//'))
    return { href, englishFallback: false };
  return editionLink(getEditionRoutes(), locale, href);
}

export function getPublishedLocalizedPaths() {
  if (!release.published || isLocalizationPreview()) return [];
  return localizationEnglishPaths.flatMap((sitePath) => availableLocales(sitePath, true).map((locale) => localePath(locale, sitePath)));
}

export function getLocalizationExportPaths() {
  return getLocalizationLocales().flatMap((locale) => [
    ...shellPaths.map((sitePath) => ({ locale, sitePath, indexable: !isLocalizationPreview() })),
    ...utilityPaths.map((sitePath) => ({ locale, sitePath, indexable: false })),
    ...getLocalizedGuideSlugs(locale).map((slug) => ({
      locale, sitePath: `/blog/${slug}`, indexable: !isLocalizationPreview() && Boolean(getLocalizedGuide(locale, slug)),
    })),
  ]);
}

export function getLocalizationProgress() {
  return TRANSLATED_LOCALES.map((locale) => {
    const guides = LOCALIZATION_COHORT.flatMap(({ slug }) => {
      const guide = readGuideTranslation(locale, slug);
      return guide ? [guide] : [];
    });
    const approved = guides.filter(hasCurrentApproval);
    return {
      locale,
      drafted: guides.length,
      approved: approved.length,
      homepageGuidesApproved: approved.filter((guide) => LOCALIZATION_COHORT.find((v) => v.slug === guide.slug)?.scope === 'home').length,
    };
  });
}
