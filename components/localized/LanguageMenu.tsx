import Link from 'next/link';
import { uiCopy } from '@/data/localization/ui';
import { LANGUAGES, localePath, type Locale } from '@/lib/i18n';
import { getLanguageAlternates, getLocalizationLocales } from '@/lib/localized-content';
import ToolLanguageLink from './ToolLanguageLink';
import styles from './Localized.module.css';

export default function LanguageMenu({ locale, path, align = locale === 'en' ? 'start' : 'end' }: {
  locale: Locale;
  path: string;
  align?: 'start' | 'end';
}) {
  const supported = getLocalizationLocales();
  if (!supported.length) return null;

  const alternatives = getLanguageAlternates(path);
  const label = locale === 'en' ? 'Language' : uiCopy[locale].language;
  const homeLabel = locale === 'en' ? 'Language home' : uiCopy[locale].localeHome;
  const languages = ['en', ...supported] as const;
  const current = LANGUAGES[locale];
  const hasSharedResult = path === '/tools/transit-pass' || path === '/tools/trip-budget';

  return (
    <details className={align === 'start' ? `${styles.languageMenu} ${styles.languageMenuStart}` : styles.languageMenu}>
      <summary>
        <span className={styles.srOnly}>{label} </span>
        <span lang={current.tag}>{current.label}</span>
      </summary>
      <ul>
        {languages.map((language) => {
          const { label: name, tag } = LANGUAGES[language];
          const alternate = alternatives[tag];
          const href = alternate ?? (language === 'en' ? path : localePath(language, '/'));
          const homeFallback = !alternate && language !== 'en' && language !== locale;
          return (
            <li key={language}>
              {language === locale ? (
                <span aria-current="page" lang={tag}>{name}</span>
              ) : hasSharedResult ? (
                <ToolLanguageLink href={href} tag={tag}><span lang={tag}>{name}</span></ToolLanguageLink>
              ) : (
                <Link href={href} hrefLang={tag}>
                  <span lang={tag}>{name}</span>
                  {homeFallback && <small>{homeLabel}</small>}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
