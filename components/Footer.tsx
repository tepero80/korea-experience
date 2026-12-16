'use client';

import { headerCopy } from '@/data/localization/header';
import { homeCategories } from '@/data/localization/home';
import { navCopy } from '@/data/localization/navigation';
import { uiCopy } from '@/data/localization/ui';
import { FOOTER_LINKS, OFFICIAL_PROFILES } from '@/lib/constants';
import { LANGUAGES } from '@/lib/i18n';
import { TRAVEL_CATEGORIES } from '@/lib/taxonomy';
import { EditionLink, useEdition } from './localized/Edition';
import CookieSettings from './site/CookieSettings';
import Wordmark from './site/Wordmark';

export default function Footer({ cookieSettings = false }: { cookieSettings?: boolean }) {
  const { locale, link } = useEdition();
  const nav = navCopy(locale);
  const t = headerCopy(locale);
  const ui = locale === 'en' ? undefined : uiCopy[locale];
  const english = ui && <small> ({nav('english')})</small>;
  const labels: Record<string, string> = {
    '/blog': t('allGuides'),
    '/tools': nav('tools'),
    '/saved': nav('saved'),
    '/about': t('about'),
    '/contact': t('contact'),
    '/advertise': t('advertise'),
    '/feed': t('feed'),
    '/privacy': ui?.privacy ?? 'Privacy',
    '/terms': t('terms'),
    '/disclaimer': t('disclaimer'),
    '/editorial-policy': ui?.editorial ?? 'Editorial standards',
  };

  return (
    <footer className="site-footer" lang={LANGUAGES[locale].tag}>
      <div className="wrap footer-grid">
        <div className="footer-about">
          <EditionLink href="/" className="wordmark">
            <Wordmark />
          </EditionLink>
          <p>{ui?.intro ?? 'Useful answers, considered routes, and practical tools for your time in Korea.'}</p>
          <EditionLink href="/editorial-policy" className="text-link">
            {t('research')}{english} <span aria-hidden="true">↗</span>
          </EditionLink>
          <nav className="footer-profiles" aria-label={t('follow')}>
            {OFFICIAL_PROFILES.map(({ name, href }) => (
              <a key={href} href={href} rel="me noreferrer" lang="en">
                {name}
              </a>
            ))}
          </nav>
        </div>
        <nav aria-label={ui ? t('topics') : 'Explore Korea'}>
          <h2>{t('topics')}</h2>
          {TRAVEL_CATEGORIES.map(({ slug, name }) => (
            <EditionLink key={slug} href={`/blog/category/${slug}`} prefetch={false}>
              {locale === 'en' ? name : homeCategories[slug].title[locale]}
            </EditionLink>
          ))}
        </nav>
        <nav aria-label={ui ? t('resources') : 'Resources'}>
          <h2>{t('resources')}</h2>
          {FOOTER_LINKS.resources.map(({ href, label, fullPage }) => (
            fullPage ? (
              <a key={href} href={href} hrefLang="en">{labels[href]}{english}</a>
            ) : (
              <EditionLink key={href} href={href} prefetch={false}>
                {ui ? labels[href] : label}{link(href).englishFallback && english}
              </EditionLink>
            )
          ))}
        </nav>
      </div>
      <div className="wrap footer-bottom">
        <p lang="en">© {new Date().getFullYear()} Korea Experience</p>
        <nav aria-label={t('policies')}>
          {FOOTER_LINKS.legal.map(({ href }) => (
            <EditionLink key={href} href={href} prefetch={false}>
              {labels[href]}{english}
            </EditionLink>
          ))}
          {cookieSettings && <CookieSettings />}
        </nav>
        <p className="footer-disclosure">{t('disclosure')}</p>
      </div>
    </footer>
  );
}
