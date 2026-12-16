'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { headerCopy } from '@/data/localization/header';
import { homeCategories } from '@/data/localization/home';
import { navCopy } from '@/data/localization/navigation';
import { uiCopy } from '@/data/localization/ui';
import { track } from '@/lib/analytics';
import {
  findGuideMatches,
  guideQueryTerms,
  indexGuides,
  type SearchGuide,
  type SearchTranslation,
} from '@/lib/guide-search';
import { LANGUAGES, type Locale } from '@/lib/i18n';
import { searchIntent } from '@/lib/search-intents';
import { TRAVEL_CATEGORIES } from '@/lib/taxonomy';
import { EditionLink, useEdition } from './localized/Edition';
import Icon from './site/Icon';

type GuideIndex = ReturnType<typeof indexGuides>;
const indexes = new Map<Locale, Promise<GuideIndex>>();
let sourceGuides: Promise<SearchGuide[]> | undefined;

async function fetchGuides<T>(path: string): Promise<T[]> {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Search unavailable');
  return response.json();
}

function loadGuideIndex(locale: Locale) {
  const cached = indexes.get(locale);
  if (cached) return cached;
  sourceGuides ??= fetchGuides<SearchGuide>('/search-index.json').catch((error: unknown) => {
    sourceGuides = undefined;
    throw error;
  });
  const request = Promise.all([
    sourceGuides,
    locale === 'en' ? [] : fetchGuides<SearchTranslation>(`/search-index-${locale}.json`),
  ])
    .then(([guides, translations]) => indexGuides(guides, translations))
    .catch((error: unknown) => {
      indexes.delete(locale);
      throw error;
    });
  indexes.set(locale, request);
  return request;
}

export default function Search({ variant = 'icon' }: { variant?: 'icon' | 'hero' }) {
  const { locale, link } = useEdition();
  const nav = navCopy(locale);
  const t = headerCopy(locale);
  const ui = locale === 'en' ? undefined : uiCopy[locale];
  const tag = LANGUAGES[locale].tag;
  const inputId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const index = useRef<GuideIndex | null>(null);
  const reported = useRef(new Set<string>());
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchGuide[]>([]);
  const [settledQuery, setSettledQuery] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const open = () => {
    dialog.current?.showModal();
    input.current?.focus();
  };
  const close = () => {
    dialog.current?.close();
    trigger.current?.focus();
  };
  useEffect(() => {
    if (variant !== 'icon') return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!document.querySelector('dialog[open]')) open();
      }
    };
    if (window.location.hash === '#search') open();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [variant]);

  async function load() {
    if (index.current || status === 'loading') return;
    setStatus('loading');
    try {
      index.current = await loadGuideIndex(locale);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }

  useEffect(() => {
    if (status !== 'ready') return;
    const timer = setTimeout(() => {
      const terms = guideQueryTerms(query);
      const found = findGuideMatches(index.current ?? [], query, terms);
      setResults(found);
      setSettledQuery(query);
      if (locale !== 'en' || !terms.length || found.length) return;
      const intent = searchIntent(query);
      if (
        !reported.current.has(intent) &&
        track('search_no_results', { term_count: terms.length, intent })
      )
        reported.current.add(intent);
    }, 160);
    return () => clearTimeout(timer);
  }, [query, status, locale]);

  return (
    <>
      <button
        ref={trigger}
        id={variant === 'icon' ? 'search' : undefined}
        lang={tag}
        onClick={open}
        className={variant === 'hero' ? 'home-search-trigger' : 'icon-button header-search'}
        aria-label={variant === 'hero' ? `${t('where')} ${nav('search')}` : nav('search')}
      >
        <Icon name="search" />
        {variant === 'hero' ? (
          <>
            <span>{t('where')}</span>
            <span className="home-search-label">{nav('search')}</span>
          </>
        ) : (
          <span>{locale === 'en' ? 'Search' : nav('search')}</span>
        )}
      </button>
      <dialog
        ref={dialog}
        lang={tag}
        className="search-dialog"
        aria-labelledby={`${inputId}-label`}
        onCancel={() => trigger.current?.focus()}
        onClick={(event) => {
          if (event.target === dialog.current) close();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !event.nativeEvent.isComposing) close();
        }}
      >
        <div className="search-dialog-top">
          <label id={`${inputId}-label`} htmlFor={inputId}>
            {t('searchHeading')}
          </label>
          <button className="icon-button" aria-label={t('closeSearch')} onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <input
          ref={input}
          id={inputId}
          name="guide-search"
          type="search"
          autoComplete="off"
          placeholder={ui?.searchPlaceholder ?? 'Try airport, winter, or vegetarian…'}
          value={query}
          onFocus={load}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="search-results" aria-live="polite">
          {status === 'loading' ? (
            <p>{t('loading')}</p>
          ) : status === 'error' ? (
            <div className="search-message">
              <p>{t('unavailable')}</p>
              <button onClick={load}>{t('retry')}</button>
              <EditionLink href="/blog" onClick={close}>
                {t('allGuides')}
              </EditionLink>
            </div>
          ) : query.trim() && settledQuery !== query ? (
            <p>{t('finding')}</p>
          ) : !query.trim() ? (
            <p>
              {ui?.searchPrompt ?? 'Search by question, place, or travel need.'} {t('escape')}
            </p>
          ) : results.length ? (
            <ul>
              {results.map((result) => {
                const path = `/blog/${result.slug}`;
                const { englishFallback } = link(path);
                const language = englishFallback ? 'en' : tag;
                const category = TRAVEL_CATEGORIES.find(({ name }) => name === result.category);
                return (
                  <li key={result.slug}>
                    <EditionLink href={path} onClick={close} prefetch={false}>
                      <span className="eyebrow">
                        {category && locale !== 'en'
                          ? homeCategories[category.slug].title[locale]
                          : result.category}
                        {englishFallback && <small>{nav('english')}</small>}
                      </span>
                      <strong lang={language}>{result.title}</strong>
                      <span lang={language}>{result.excerpt}</span>
                      <small>{result.reviewed ? t('reviewed') : t('archive')}</small>
                    </EditionLink>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="search-message">
              <p>{t('noMatches')}</p>
              <EditionLink href="/blog" onClick={close}>
                {t('browse')}
              </EditionLink>
              <EditionLink href="/contact" onClick={close}>
                {t('contact')}
                {ui && <small> ({nav('english')})</small>}
              </EditionLink>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
