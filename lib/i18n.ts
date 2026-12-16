export const TRANSLATED_LOCALES = ['ko', 'ja', 'zh-hans', 'zh-hant', 'vi', 'id', 'th'] as const;
export const EDITION_ORDER = ['en', ...TRANSLATED_LOCALES] as const;
export type LocalizedLocale = (typeof TRANSLATED_LOCALES)[number];
export type Locale = 'en' | LocalizedLocale;

export const LANGUAGES = {
  en: { label: 'English', tag: 'en', ogLocale: 'en_US' },
  ko: { label: '한국어', tag: 'ko', ogLocale: 'ko_KR' },
  ja: { label: '日本語', tag: 'ja', ogLocale: 'ja_JP' },
  'zh-hans': { label: '简体中文', tag: 'zh-Hans', ogLocale: 'zh_CN' },
  'zh-hant': { label: '繁體中文', tag: 'zh-Hant', ogLocale: 'zh_TW' },
  vi: { label: 'Tiếng Việt', tag: 'vi', ogLocale: 'vi_VN' },
  id: { label: 'Bahasa Indonesia', tag: 'id', ogLocale: 'id_ID' },
  th: { label: 'ไทย', tag: 'th', ogLocale: 'th_TH' },
} satisfies Record<Locale, { label: string; tag: string; ogLocale: string }>;

export function isLocalizedLocale(value: string): value is LocalizedLocale {
  return (TRANSLATED_LOCALES as readonly string[]).includes(value);
}

export function localePath(locale: Locale, path: string): string {
  if (!path.startsWith('/') || path.startsWith('//')) throw Error(`Invalid site path: ${path}`);
  if (locale === 'en') return path;
  return `/${locale}${path === '/' ? '' : path}`;
}

export const LANGUAGE_CODES: Record<Locale, string> = {
  en: 'EN',
  ko: 'KO',
  ja: 'JA',
  'zh-hans': '简',
  'zh-hant': '繁',
  vi: 'VI',
  id: 'ID',
  th: 'TH',
};

export function accountPath(locale: Locale) {
  return locale === 'en' ? '/community/account' : '/community/account?lang=' + locale;
}

export function localizedShareUrl(locale: Locale, url: string) {
  if (locale === 'en') return url;
  const destination = new URL(url);
  destination.pathname = localePath(locale, destination.pathname);
  return destination.href;
}

/** Only public guide and itinerary destinations belong in an account handoff. */
export function signInPath(locale: Locale, source: 'itinerary' | { guideSlug: string }) {
  const target =
    source === 'itinerary'
      ? localePath(locale, '/tools/itinerary')
      : '/blog/' + source.guideSlug + '#discussion';
  return (
    accountPath(locale) + (locale === 'en' ? '?' : '&') + 'returnTo=' + encodeURIComponent(target)
  );
}
