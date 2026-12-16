import { readerIcons } from '../../../lib/reader-icons';
import { navCopy } from '../../../data/localization/navigation';
import { NAV_LINKS, SITE_CONFIG } from '../../../lib/constants';
import {
  accountPath,
  isLocalizedLocale,
  LANGUAGES,
  LANGUAGE_CODES,
  localePath,
  TRANSLATED_LOCALES,
  type Locale,
} from '../../../lib/i18n';

export function accountLanguage(values?: string[]): Locale {
  return values?.length === 1 && isLocalizedLocale(values[0]) ? values[0] : 'en';
}

const languages = ['en', ...TRANSLATED_LOCALES] as const;

// On a sign-in handoff, change only the menu. Keep the validated destination on
// the original form, out of language URLs, cookies and browser storage.
export function AccountLanguageTemplates({ locale }: { locale: Locale }) {
  return (
    <>
      {languages
        .filter((lang) => lang !== locale)
        .map((lang) => (
          <template data-account-language="">
            <ReaderHeader accountLocale={lang} />
          </template>
        ))}
    </>
  );
}

function MenuIcon({ name }: { name: 'search' | 'bookmark' | 'account' | 'menu' }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={readerIcons[name]} />
    </svg>
  );
}

export function ReaderHeader({ accountLocale }: { accountLocale?: Locale }) {
  const locale = accountLocale ?? 'en';
  const t = navCopy(locale);
  const home = (path: string) => SITE_CONFIG.url + localePath(locale, path);
  const links = (desktop = false) => (
    <>
      {NAV_LINKS.map(({ label, href }) => (
        <a
          href={home(href)}
          aria-label={locale === 'en' && label === 'tools' ? 'Travel tools' : undefined}
        >
          {t(label)}
        </a>
      ))}
      <a className="reader-search" href={home('/blog#search')}>
        {desktop && <MenuIcon name="search" />}
        <span>{t('search')}</span>
      </a>
      <a
        id={desktop ? 'reader-saved' : undefined}
        className="reader-action"
        href={home('/saved')}
        title={t('saved')}
        aria-label={t('saved')}
      >
        {desktop ? <MenuIcon name="bookmark" /> : t('saved')}
      </a>
      <a
        className="reader-action"
        href={accountPath(locale)}
        title={t('account')}
        aria-label={t('account')}
      >
        {desktop ? <MenuIcon name="account" /> : t('account')}
      </a>
    </>
  );

  return (
    <header
      id="reader-header"
      lang={LANGUAGES[locale].tag}
      data-account-path={accountLocale && accountPath(accountLocale)}
    >
      <a href={home('/')} className="wordmark" aria-label={'Korea Experience ' + t('home')}>
        <img
          src="https://koreaexperience.com/brand/stamp-small.webp"
          className="brand-stamp"
          width="42"
          height="56"
          alt=""
        />
        <span lang="en">Korea Experience</span>
      </a>
      <nav className="community-desktop-nav" aria-label={t('mainMenu')}>
        {links(true)}
      </nav>
      {accountLocale && (
        <details className="account-language" name="reader-menu">
          <summary aria-label={t('language') + ' ' + LANGUAGES[locale].label}>
            <span>{LANGUAGES[locale].label}</span>
            <b aria-hidden="true">{LANGUAGE_CODES[locale]}</b>
          </summary>
          <ul>
            {languages.map((lang) => (
              <li lang={LANGUAGES[lang].tag}>
                {lang === locale ? (
                  <span aria-current="page">{LANGUAGES[lang].label}</span>
                ) : (
                  <a href={accountPath(lang)} hreflang="en">
                    {LANGUAGES[lang].label}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
      <details className="community-menu" name="reader-menu">
        <summary aria-label={t('menu')}>
          <MenuIcon name="menu" />
        </summary>
        <nav aria-label={locale === 'en' ? 'Mobile navigation' : t('mainMenu')}>{links()}</nav>
      </details>
    </header>
  );
}
