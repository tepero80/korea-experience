'use client';

import { useState } from 'react';
import { navCopy } from '@/data/localization/navigation';
import { LANGUAGES, type Locale } from '@/lib/i18n';
import { useEdition, useLanguageSwitch } from './Edition';
import styles from './Localized.module.css';

const shortName: Record<Locale, string> = {
  en: 'EN', ko: 'KO', ja: 'JA', 'zh-hans': '简', 'zh-hant': '繁', vi: 'VI', id: 'ID', th: 'TH',
};

export default function LanguageMenu() {
  const { locale, routes } = useEdition();
  const switchTo = useLanguageSwitch();
  // Re-read the URL on open, including a map pin changed with history.replaceState.
  const [, setOpen] = useState(false);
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
        <span className={styles.languageName} data-code={shortName[locale]} lang={current.tag}>{current.label}</span>
      </summary>
      <ul>
        {languages.map((language) => {
          const { label, tag } = LANGUAGES[language];
          const href = switchTo(language);
          const translated = href.split(/[/#?]/, 2)[1] === language;
          return (
            <li key={language}>
              {language === locale ? (
                <span aria-current="page" lang={tag}>{label}</span>
              ) : (
                <a href={href} hrefLang={translated ? tag : 'en'} lang={tag}>{label}</a>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
