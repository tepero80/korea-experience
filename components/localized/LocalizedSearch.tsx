'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { reportMissingSearch } from '@/lib/search-measurement';
import { EditionLink } from './Edition';
import { filterLocalizedGuides, type SearchableGuide } from './guide-filter';
import styles from './Localized.module.css';

type SearchCopy = {
  searchLabel: string; searchPlaceholder: string; searchPrompt: string; searchResults: string;
  noResults: string; listAll: string; listFewer: string;
};

export default function LocalizedSearch({ items, copy }: { items: SearchableGuide[]; copy: SearchCopy }) {
  const inputId = useId();
  const composing = useRef(false);
  const [value, setValue] = useState('');
  const [query, setQuery] = useState('');
  const matches = query.trim() ? filterLocalizedGuides(items, query) : items;
  const visible = query.trim() ? matches : matches.slice(0, 8);
  const reported = useRef(new Set<string>());
  useEffect(() => {
    if (!items.length || matches.length || value !== query || composing.current) return;
    const timer = setTimeout(() => reportMissingSearch(query, reported.current), 160);
    return () => clearTimeout(timer);
  }, [items.length, matches.length, value, query]);

  return (
    <div className={styles.search}>
      {items.length > 0 && (
        <div role="search" aria-label={copy.searchLabel}>
          <label htmlFor={inputId}>{copy.searchLabel}</label>
          <input
            id={inputId}
            type="search"
            aria-describedby={`${inputId}-hint`}
            value={value}
            placeholder={copy.searchPlaceholder}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={(event) => {
              composing.current = false;
              setValue(event.currentTarget.value);
              setQuery(event.currentTarget.value);
            }}
            onChange={(event) => {
              setValue(event.currentTarget.value);
              if (!composing.current) setQuery(event.currentTarget.value);
            }}
          />
          <p id={`${inputId}-hint`}>{copy.searchPrompt}</p>
        </div>
      )}
      <span className={styles.srOnly} role="status">
        {matches.length ? copy.searchResults.replace('{count}', String(matches.length)) : copy.noResults}
      </span>
      {visible.length ? (
        <ul id={`${inputId}-results`} className={styles.index}>
          {visible.map((item) => (
            <li key={item.slug}>
              <Link href={item.href}>{item.title}</Link>
              <p>{item.excerpt}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p>{copy.noResults} <EditionLink href="/blog">{copy.listAll}</EditionLink></p>
      )}
      {matches.length > visible.length && (
        <details className={styles.directory}>
          <summary className={styles.indexButton}>
            <span>{copy.listAll} ({matches.length})</span>
            <span>{copy.listFewer}</span>
          </summary>
          <ul className={styles.index}>
            {matches.slice(visible.length).map((item) => (
              <li key={item.slug}>
                <Link href={item.href} prefetch={false}>{item.title}</Link>
                <p>{item.excerpt}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
