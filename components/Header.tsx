'use client';

import { useEffect, useRef, useState } from 'react';
import { headerCopy } from '@/data/localization/header';
import { navCopy } from '@/data/localization/navigation';
import { uiCopy } from '@/data/localization/ui';
import { NAV_LINKS } from '@/lib/constants';
import { LANGUAGES } from '@/lib/i18n';
import { EditionLink, useEdition } from './localized/Edition';
import LanguageMenu from './localized/LanguageMenu';
import Search from './Search';
import Icon from './site/Icon';
import Wordmark from './site/Wordmark';

const accountLinks = [
  { href: '/saved', label: 'saved', icon: 'bookmark' },
  { href: '/saved#account', label: 'account', icon: 'account' },
] as const;

export default function Header() {
  const { locale, sitePath } = useEdition();
  const nav = navCopy(locale);
  const t = headerCopy(locale);
  const ui = locale === 'en' ? undefined : uiCopy[locale];
  const header = useRef<HTMLElement>(null);
  const mobile = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const disclosure = () => header.current?.querySelector<HTMLDetailsElement>('details[open]');
    function dismiss(event: Event) {
      const menu = disclosure();
      if (menu && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      const menu = disclosure();
      if (!menu) return;
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, []);

  function closeMobile() {
    if (mobile.current) mobile.current.open = false;
  }
  const sections = NAV_LINKS.map(({ href, label }) => (
    <EditionLink key={href} href={href} aria-current={sitePath === href ? 'page' : undefined}>
      {nav(label)}
    </EditionLink>
  ));

  return (
    <header ref={header} className="site-header" lang={LANGUAGES[locale].tag}>
      <a href="#main-content" className="skip-link">{ui?.skip ?? 'Skip to content'}</a>
      <div className="site-header-inner">
        <EditionLink
          href="/"
          className="wordmark"
          aria-label={locale === 'en' ? 'Korea Experience home' : `Korea Experience ${nav('home')}`}
        >
          <Wordmark />
        </EditionLink>
        <nav aria-label={ui?.navigation ?? 'Main navigation'} className="desktop-nav">
          {sections}
        </nav>
        <div className="header-actions">
          <Search key={locale} />
          {accountLinks.map(({ href, label, icon }) => (
            <EditionLink key={href} href={href} className="icon-button header-account" aria-label={nav(label)} title={nav(label)}>
              <Icon name={icon} />
            </EditionLink>
          ))}
          <LanguageMenu />
          <details
            ref={mobile}
            name="publication-navigation"
            className="mobile-menu-button"
            onToggle={(event) => setOpen(event.currentTarget.open)}
          >
            <summary className="icon-button" role="button" aria-label={open ? t('closeMenu') : t('openMenu')}>
              <Icon name={open ? 'close' : 'menu'} />
            </summary>
            <nav className="mobile-nav" aria-label={ui?.navigation ?? 'Mobile navigation'} onClick={closeMobile}>
              {sections}
              {accountLinks.map(({ href, label, icon }) => (
                <EditionLink key={href} href={href}>
                  {nav(label)}
                  <Icon name={icon} />
                </EditionLink>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
