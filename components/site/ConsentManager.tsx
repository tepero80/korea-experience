'use client';
import { consentCopy } from '@/data/localization/consent';
import { LANGUAGES } from '@/lib/i18n';
import { EditionLink, useEdition } from '@/components/localized/Edition';
import { useEffect, useState } from 'react';
import { readAnalyticsPreference, saveAnalyticsPreference } from '@/lib/analytics';
export default function ConsentManager() {
  const { locale } = useEdition();
  const t = consentCopy(locale);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (location.hostname === 'koreaexperience.com' && !readAnalyticsPreference()) setVisible(true);
    const open = () => setVisible(true);
    window.addEventListener('ke-open-consent', open);
    return () => window.removeEventListener('ke-open-consent', open);
  }, []);
  function choose(value: 'accepted' | 'essential') {
    if (saveAnalyticsPreference(value)) {
      setError(false);
      setVisible(false);
    } else {
      setError(true);
    }
  }
  if (!visible) return null;
  return (
    <aside
      className="consent-banner no-print"
      lang={LANGUAGES[locale].tag}
      aria-label={t('preferences')}
    >
      <div>
        <strong>{t('title')}</strong>
        <p>
          {t('notice')} <EditionLink href="/privacy">{t('privacy')}</EditionLink>
        </p>
        {error && <p role="status">{t('error')}</p>}
      </div>
      <div>
        <button className="button button-light" onClick={() => choose('essential')}>
          {t('essential')}
        </button>
        <button className="button button-dark" onClick={() => choose('accepted')}>
          {t('allow')}
        </button>
        {error && (
          <button className="button button-light" onClick={() => setVisible(false)}>
            {t('dismiss')}
          </button>
        )}
      </div>
    </aside>
  );
}
