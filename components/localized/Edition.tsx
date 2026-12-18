'use client';

import Link from 'next/link';
import { pendingSaves } from '@/lib/saved';
import { usePathname } from 'next/navigation';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from 'react';
import {
  editionLink,
  editionSwitch,
  interfaceLocale,
  sitePathFor,
  type EditionRoutes,
} from '@/lib/edition-routes';
import { LANGUAGES, type Locale } from '@/lib/i18n';

type Edition = {
  locale: Locale;
  sitePath: string;
  routes: EditionRoutes;
  englishFallback: boolean;
  link: (href: string) => ReturnType<typeof editionLink>;
};

const EditionContext = createContext<Edition>({
  locale: 'en',
  sitePath: '/',
  routes: { common: [], extra: {}, locales: [] },
  englishFallback: false,
  link: (href) => ({ href, englishFallback: false }),
});
type PublicResult = { sitePath: string; search: string };
const ResultContext = createContext<PublicResult | null>(null);
const SetResultContext = createContext<(result: PublicResult | null) => void>(() => {});

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  window.addEventListener('popstate', onChange);
  window.addEventListener('pageshow', onChange);
  return () => {
    window.removeEventListener('hashchange', onChange);
    window.removeEventListener('popstate', onChange);
    window.removeEventListener('pageshow', onChange);
  };
}

const empty = () => '';
const search = () => window.location.search;
const hash = () => window.location.hash;

export function EditionProvider({
  locale: contentLocale,
  routes,
  children,
}: {
  locale: Locale;
  routes: EditionRoutes;
  children: ReactNode;
}) {
  const sitePath = sitePathFor(usePathname() || '/');
  const query = useSyncExternalStore(subscribe, search, empty);
  const locale = interfaceLocale(routes, contentLocale, query);
  const [result, setResult] = useState<PublicResult | null>(null);
  const value = useMemo<Edition>(
    () => ({
      locale,
      routes,
      sitePath,
      englishFallback: locale !== contentLocale,
      link: (href) => editionLink(routes, locale, href),
    }),
    [contentLocale, locale, routes, sitePath],
  );

  return (
    <EditionContext.Provider value={value}>
      <SetResultContext.Provider value={setResult}>
        <ResultContext.Provider value={result}>{children}</ResultContext.Provider>
      </SetResultContext.Provider>
    </EditionContext.Provider>
  );
}

export function useEdition() {
  return useContext(EditionContext);
}

/** Only completed public tool results supply a newer query than the incoming URL. */
export function usePublicToolResult(url?: string) {
  const publish = useContext(SetResultContext);
  useEffect(() => {
    if (!url) return;
    const parsed = new URL(url);
    if (!parsed.search) return;
    publish({ sitePath: sitePathFor(parsed.pathname), search: parsed.search });
    return () => publish(null);
  }, [publish, url]);
}

export function useLanguageSwitch() {
  const { routes, sitePath } = useEdition();
  const result = useContext(ResultContext);
  const query = useSyncExternalStore(subscribe, search, empty);
  const anchor = useSyncExternalStore(subscribe, hash, empty);
  const latest = result?.sitePath === sitePath ? result.search : query;
  const source = editionSwitch(routes, 'en', sitePath, latest, anchor);
  return (locale: Locale) => editionLink(routes, locale, source).href;
}

let privateNavigation = 0;

async function openPrivatePage(href: string) {
  const choice = ++privateNavigation;
  const from = window.location.href;
  // A full navigation discards the in-memory queue. Include edits made while waiting.
  for (let writes = pendingSaves(); writes; writes = pendingSaves()) {
    await writes;
    if (choice !== privateNavigation || window.location.href !== from) return;
  }
  window.location.assign(href);
}

export function EditionLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const { link, locale } = useEdition();
  const target = link(href);
  const path = sitePathFor(target.href.split(/[?#]/, 1)[0]);
  return (
    <Link
      prefetch={false}
      hrefLang={target.englishFallback ? 'en' : LANGUAGES[locale].tag}
      {...props}
      onNavigate={path === '/saved' || path === '/tools/itinerary' ? (event) => {
        // A new document isolates private lists from scripts loaded on public pages.
        event.preventDefault();
        void openPrivatePage(target.href);
      } : props.onNavigate}
      href={target.href}
    />
  );
}
