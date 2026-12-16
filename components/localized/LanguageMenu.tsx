'use client';

import { type MouseEvent, useRef, useState } from 'react';
import { pendingSaves } from '@/lib/saved';
import { navCopy } from '@/data/localization/navigation';
import { LANGUAGES, LANGUAGE_CODES } from '@/lib/i18n';
import { useEdition, useLanguageSwitch } from './Edition';
import styles from './Localized.module.css';

export default function LanguageMenu() {
  const { locale, routes } = useEdition();
  const switchTo = useLanguageSwitch();
  // Re-read the URL on open, including a map pin changed with history.replaceState.
  const [, setOpen] = useState(false);
  const choice = useRef(0);
  function switchEdition(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
      return;
    // An edition link replaces the document. Do not abandon a queued second edit.
    const writes = pendingSaves();
    if (!writes) return;
    event.preventDefault();
    const anchor = event.currentTarget;
    const index = ++choice.current;
    void writes.then(() => {
      if (index === choice.current && anchor.isConnected) window.location.assign(anchor.href);
    });
  }
  if (!routes.locales.length) return null;
  const current = LANGUAGES[locale];
  const languages = ['en', ...routes.locales] as const;

  return (
    <details
      className={styles.languageMenu}
      name="publication-navigation"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary aria-label={`${navCopy(locale)('language')} ${current.label}`}>
        <span className={styles.languageName} data-code={LANGUAGE_CODES[locale]} lang={current.tag}>
          {current.label}
        </span>
      </summary>
      <ul>
        {languages.map((language) => {
          const { label, tag } = LANGUAGES[language];
          const href = switchTo(language);
          const translated = href.split(/[/#?]/, 2)[1] === language;
          return (
            <li key={language}>
              {language === locale ? (
                <span aria-current="page" lang={tag}>
                  {label}
                </span>
              ) : (
                <a
                  href={href}
                  onClick={switchEdition}
                  hrefLang={translated ? tag : 'en'}
                  lang={tag}
                >
                  {label}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
