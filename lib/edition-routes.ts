import {readPlayId,readMatch} from './play/campaign';
import { DEBUT_PATH } from './debut-campaign';
import { readCrew } from './debut';
import { SITE_CONFIG } from './constants';
import { isLocalizedLocale, localePath, type Locale, type LocalizedLocale } from './i18n';
import { shareCardUrl } from './share-card-url';

/** Public paths shared by all editions, plus any that have only some approved translations. */
export type EditionRoutes = {
  locales: readonly LocalizedLocale[];
  common: readonly string[];
  extra: Partial<Record<LocalizedLocale, readonly string[]>>;
};

export function sitePathFor(pathname: string): string {
  const first = pathname.split('/')[1];
  const path = isLocalizedLocale(first) ? pathname.slice(first.length + 1) : pathname;
  return path.replace(/\/$/, '') || '/';
}

export function interfaceLocale(routes: EditionRoutes, current: Locale, search: string): Locale {
  if (current !== 'en') return current;
  const values = new URLSearchParams(search).getAll('lang');
  return values.length === 1 && isLocalizedLocale(values[0]) && routes.locales.includes(values[0])
    ? values[0]
    : 'en';
}

function hasEdition(routes: EditionRoutes, locale: LocalizedLocale, path: string) {
  return routes.common.includes(path) || routes.extra[locale]?.includes(path);
}

/** Resolve an authored site link. Leave external URLs, downloads and the account service alone. */
export function editionLink(routes: EditionRoutes, locale: Locale, href: string) {
  if (locale === 'en' || !href.startsWith('/') || href.startsWith('//'))
    return { href, englishFallback: false };
  const [target, hash] = href.split('#', 2);
  const [pathname, search] = target.split('?', 2);
  const path = pathname.replace(/\/$/, '') || '/';
  if (!/^\/[a-z0-9/-]*$/.test(path) || /^\/(?:community|api)(?:\/|$)/.test(path))
    return { href, englishFallback: true };
  if (isLocalizedLocale(path.split('/')[1])) return { href, englishFallback: false };
  const translated = hasEdition(routes, locale, path);
  const params = new URLSearchParams(search);
  if (translated) params.delete('lang');
  else params.set('lang', locale);
  return {
    href:
      (translated ? localePath(locale, path) : path) +
      (params.size ? '?' + params.toString() : '') +
      (hash ? '#' + hash : ''),
    englishFallback: !translated,
  };
}

function publicFragment(path: string, hash: string) {
  if (path === DEBUT_PATH && readCrew(hash).length) return hash;
  if (path === '/saved' && hash === '#account') return hash;
  if (path === '/' && /^#map-(?:busan|seoul|gyeongju|jeonju|jeju|sokcho)$/.test(hash)) return hash;
  return '';
}

/** Browser query strings are untrusted. Reconstruct only a reviewed tool's public result. */
export function editionSwitch(
  routes: EditionRoutes,
  locale: Locale,
  path: string,
  search = '',
  hash = '',
): string {
  if (!/^\/(?!\/)[a-z0-9/-]*$/.test(path) || /^\/(?:community|api)(?:\/|$)/.test(path))
    return localePath(locale, '/');
  if (path === '/play') {
    const id = readPlayId(search);
    const result = id ? readMatch(hash,id) : null;
    const link = id ? '?id='+id+(result===null?'':'#match='+id+'.'+result) : '';
    return editionLink(routes,locale,path+link).href;
  }
  let query = '';
  if (path.startsWith('/tools/') && search) {
    try {
      const url = new URL(path, SITE_CONFIG.url);
      url.search = search;
      query = new URL(shareCardUrl(url.href)).search;
    } catch {
      // An invalid or unrecognized result can still switch to the same tool.
    }
  }
  return editionLink(routes, locale, path + query + publicFragment(path, hash)).href;
}
