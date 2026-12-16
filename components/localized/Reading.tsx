'use client';

import type { ComponentProps } from 'react';
import { homeCategories } from '@/data/localization/home';
import { navCopy } from '@/data/localization/navigation';
import { readingCopy } from '@/data/localization/reading';
import { LANGUAGES, type Locale } from '@/lib/i18n';
import { categoryById, type CategoryId } from '@/lib/taxonomy';
import { EditionLink, useEdition } from './Edition';
import { controlsCopy } from '@/data/localization/reader-controls';

type Phrase = Parameters<ReturnType<typeof readingCopy>>[0];
type Values = Record<string, string | number>;

export function ReadingText({ name, values }: { name: Phrase; values?: Values }) {
  const { locale } = useEdition();
  const text = readingCopy(locale)(name, values);
  return locale === 'en' ? text : <span lang={LANGUAGES[locale].tag}>{text}</span>;
}

export function NavText({ name }: { name: Parameters<ReturnType<typeof navCopy>>[0] }) {
  const { locale } = useEdition();
  const text = navCopy(locale)(name);
  return locale === 'en' ? text : <span lang={LANGUAGES[locale].tag}>{text}</span>;
}

export function CategoryName({ id }: { id: CategoryId }) {
  const { locale } = useEdition();
  if (locale === 'en') return categoryById(id)?.name;
  return <span lang={LANGUAGES[locale].tag}>{homeCategories[id].title[locale]}</span>;
}

export function ReadingNav({
  label,
  city,
  ...props
}: ComponentProps<'nav'> & {
  label: 'breadcrumb' | 'onPage' | 'destGuides' | 'topics' | 'older' | 'trip';
  city?: string;
}) {
  const { locale } = useEdition();
  let name: string;
  switch (label) {
    case 'breadcrumb':
      name = navCopy(locale)(label);
      break;
    case 'trip':
      name =
        locale === 'en'
          ? 'Plan a trip to ' + city
          : controlsCopy(locale)(label, { city: city ?? '' });
      break;
    case 'topics':
    case 'older':
      name = controlsCopy(locale)(label);
      break;
    default:
      name = readingCopy(locale)(label);
  }
  return <nav {...props} aria-label={name} lang={LANGUAGES[locale].tag} />;
}

export function ReadingLanguage() {
  const { locale, englishFallback } = useEdition();
  if (!englishFallback) return null;
  return (
    <div className="reading-language" data-reading-language="en" lang={LANGUAGES[locale].tag}>
      {readingCopy(locale)('language')}
    </div>
  );
}

const dateFormats: Partial<Record<Locale, Intl.DateTimeFormat>> = {};

export function ReadingDate({
  date,
  label,
}: {
  date: string;
  label:
    | 'verifiedDate'
    | 'archiveDate'
    | 'published'
    | 'recorded'
    | 'updated'
    | 'verified'
    | 'sourceNote';
}) {
  const { locale } = useEdition();
  const t = readingCopy(locale);
  const tag = LANGUAGES[locale].tag;
  const format = (dateFormats[locale] ??= new Intl.DateTimeFormat(tag, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
    calendar: 'gregory',
  }));
  const formatted = format.format(new Date(date));
  if (label === 'sourceNote') return <span lang={tag}>{t('sourceNote', { date: formatted })}</span>;
  return (
    <span lang={tag}>
      {t(label)} <time dateTime={date}>{formatted}</time>
    </span>
  );
}

export function ReadingTime({ text }: { text: string }) {
  const n = text.match(/^(\d+) min read$/)?.[1];
  return n ? <ReadingText name="readTime" values={{ n }} /> : text;
}

type Control = Parameters<ReturnType<typeof controlsCopy>>[0];

export function ControlText({ name, values }: { name: Control; values?: Values }) {
  const { locale } = useEdition();
  const text = controlsCopy(locale)(name, values);
  return locale === 'en' ? text : <span lang={LANGUAGES[locale].tag}>{text}</span>;
}

function guidePageHref(page: number) {
  return page === 1 ? '/blog' : '/blog/page/' + page;
}

export function PageControls({
  page,
  total,
  count,
}: {
  page: number;
  total: number;
  count: number;
}) {
  const { locale, link } = useEdition();
  const t = controlsCopy(locale);
  return (
    <>
      <div className="list-meta" lang={LANGUAGES[locale].tag}>
        <span>
          {t('published', { count })} · {t('page', { n: page, total })}
        </span>
        <EditionLink href="/blog/category">{t('browse')}</EditionLink>
        <EditionLink href="/editorial-policy">{t('review')}</EditionLink>
      </div>
      {total > 1 && (
        <details className="guide-directory library-page-jump" lang={LANGUAGES[locale].tag}>
          <summary>{t('jump')}</summary>
          <nav aria-label={t('choose')}>
            <ol role="list">
              {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
                <li key={n}>
                  {n === page ? (
                    <span aria-current="page">
                      <span className="sr-only">{t('pageNo', { n })}</span>
                      <span aria-hidden="true">{n}</span>
                    </span>
                  ) : (
                    <a href={link(guidePageHref(n)).href} aria-label={t('pageNo', { n })}>
                      {n}
                    </a>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        </details>
      )}
    </>
  );
}

export function Pagination({ page, total }: { page: number; total: number }) {
  const { locale } = useEdition();
  const t = controlsCopy(locale);
  return (
    <nav className="pagination" lang={LANGUAGES[locale].tag} aria-label={t('pages')}>
      {page > 1 ? (
        <EditionLink href={guidePageHref(page - 1)} className="button button-light">
          ← {t('previous')}
        </EditionLink>
      ) : (
        <span />
      )}
      <span>{t('page', { n: page, total })}</span>
      {page < total ? (
        <EditionLink href={guidePageHref(page + 1)} className="button button-light">
          {t('nextPage')} →
        </EditionLink>
      ) : (
        <span />
      )}
    </nav>
  );
}

export function TopicDescription({ id, original }: { id: CategoryId; original: string }) {
  const { locale } = useEdition();
  return locale === 'en' ? (
    original
  ) : (
    <span lang={LANGUAGES[locale].tag}>{homeCategories[id].question[locale]}</span>
  );
}

export function CategoryHeading() {
  const { locale } = useEdition();
  return locale === 'en' ? (
    <>
      Guides for every
      <br />
      <em>part of your trip.</em>
    </>
  ) : (
    <ControlText name="library" />
  );
}
