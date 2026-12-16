'use client';

import { headerCopy } from '@/data/localization/header';
import { navCopy } from '@/data/localization/navigation';
import { LANGUAGES } from '@/lib/i18n';
import { EditionLink, useEdition } from '../localized/Edition';

export default function CookieSettings() {
  const { locale } = useEdition();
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
      <EditionLink href="/privacy#advertising-choices" lang={tag}>
        {t('adPrivacy')}{locale !== 'en' && <small> ({navCopy(locale)('english')})</small>}
      </EditionLink>
    </>
  );
}
