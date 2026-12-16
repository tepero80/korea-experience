import type { Metadata } from 'next';
import { SITE_CONFIG } from './constants';
import { LANGUAGES, localePath, type LocalizedLocale } from './i18n';
import { getPublishedAlternates, isLocalizationPreview } from './localized-content';
import { searchVisibility } from './search-visibility';

export function languageMetadata(sitePath: string) {
  const alternates = getPublishedAlternates(sitePath);
  return Object.keys(alternates).length === 0 ? undefined :
    Object.fromEntries(Object.entries(alternates).map(([tag, href]) => [tag, SITE_CONFIG.url + href]));
}

export function localizedMetadata({ locale, sitePath, title, description, image, index = true }: {
  locale: LocalizedLocale;
  sitePath: string;
  title: string;
  description?: string;
  image?: string;
  index?: boolean;
}): Metadata {
  const canonical = SITE_CONFIG.url + localePath(locale, sitePath);
  const indexable = index && !isLocalizationPreview();
  return {
    title: { absolute: `${title} | Korea Experience` },
    description,
    alternates: { canonical, languages: indexable ? languageMetadata(sitePath) : undefined },
    robots: searchVisibility(indexable, !isLocalizationPreview()),
    openGraph: {
      type: /^\/blog\/[a-z0-9-]+$/.test(sitePath) ? 'article' : 'website',
      title, description, url: canonical, siteName: SITE_CONFIG.name, locale: LANGUAGES[locale].ogLocale,
      images: [{ url: image || '/images/cards/korea-experience.jpg', alt: title }],
    },
  };
}
