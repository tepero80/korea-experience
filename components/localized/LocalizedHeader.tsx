import Link from 'next/link';
import { uiCopy } from '@/data/localization/ui';
import { localePath, type LocalizedLocale } from '@/lib/i18n';
import LanguageMenu from './LanguageMenu';
import styles from './Localized.module.css';

export default function LocalizedHeader({ locale, path = '/' }: { locale: LocalizedLocale; path?: string }) {
  const t = uiCopy[locale];
  const home = localePath(locale, '/');
  return (
    <header className={`site-header ${styles.header}`}>
      <a className={styles.skip} href="#main-content">{t.skip}</a>
      <div className="wrap site-header-inner">
        <Link href={home} className="wordmark">
          <span className="brand-mark" aria-hidden="true">K<span>°</span></span>
          <span lang="en">Korea <span className="brand-second">Experience</span></span>
        </Link>
        <nav className={styles.nav} aria-label={t.navigation}>
          <Link href={`${home}#guides`}>{t.guides}</Link>
          <Link href={localePath(locale, '/destinations')} aria-current={path === '/destinations' ? 'page' : undefined}>{t.destinations}</Link>
          <Link href={`${home}#tools`}>{t.tools}</Link>
          <LanguageMenu locale={locale} path={path} />
        </nav>
      </div>
    </header>
  );
}

export function LocalizedFooter({ locale }: { locale: LocalizedLocale }) {
  const t = uiCopy[locale];
  return (
    <footer className={styles.footer}>
      <div className="wrap">
        <Link href={localePath(locale, '/')} className={styles.brand} lang="en">Korea Experience</Link>
        <nav aria-label={t.editorial}>
          <Link href="/editorial-policy" hrefLang="en">{t.editorial} <small>{t.english}</small></Link>
          <Link href="/privacy" hrefLang="en">{t.privacy} <small>{t.english}</small></Link>
          <Link href="/contact" hrefLang="en">{t.contact} <small>{t.english}</small></Link>
        </nav>
      </div>
    </footer>
  );
}
