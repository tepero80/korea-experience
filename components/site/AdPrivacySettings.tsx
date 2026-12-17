'use client';
import { useEffect, useState } from 'react';
import { useEdition } from '@/components/localized/Edition';
import config from '@/data/ad-config.json';
import { consentCopy } from '@/data/localization/consent';
import { LANGUAGES } from '@/lib/i18n';
declare global {
  interface Window {
    googlefc?: {
      callbackQueue: Array<(() => void) | { CONSENT_API_READY: () => void }>;
      showRevocationMessage?: () => void;
    };
  }
}
export default function AdPrivacySettings() {
  const { locale } = useEdition();
  const t = consentCopy(locale);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (location.hostname !== 'koreaexperience.com' || !config.enabled || !config.cmpVerified)
      return;
    let active = true;
    window.googlefc ||= { callbackQueue: [] };
    window.googlefc.callbackQueue ||= [];
    window.googlefc.callbackQueue.push({ CONSENT_API_READY: () => active && setReady(true) });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div id="advertising-choices" lang={LANGUAGES[locale].tag}>
      <button
        className="button button-light"
        disabled={!ready}
        onClick={() => {
          window.googlefc?.callbackQueue.push(() => window.googlefc?.showRevocationMessage?.());
        }}
      >
        {t('manageAdPrivacy')}
      </button>
      <p className="small-note">{t('adPrivacyHelp')}</p>
    </div>
  );
}
