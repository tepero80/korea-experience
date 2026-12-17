'use client';

import { headerCopy } from '@/data/localization/header';
import { navCopy } from '@/data/localization/navigation';
import { LANGUAGES } from '@/lib/i18n';
import { useEdition } from '../localized/Edition';

export default function CookieSettings() {
  const { locale, link } = useEdition();
  const t = headerCopy(locale);
  const tag = LANGUAGES[locale].tag;
  return (
    <>
      <button
        className="cookie-settings"
        lang={tag}
        onClick={() => window.dispatchEvent(new Event('ke-open-consent'))}
      >
        {t('cookies')}
      </button>
      <a href={link('/privacy#advertising-choices').href} lang={tag} hrefLang="en">
        {t('adPrivacy')}{locale !== 'en' && <small> ({navCopy(locale)('english')})</small>}
      </a>
    </>
  );
}
