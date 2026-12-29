'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { loadAdSense } from './AdSlot';
import { fieldLanding } from '@/lib/field-campaign';
import { playLanding } from '@/lib/play/campaign';
import { debutLanding } from '@/lib/debut-campaign';
import { leaveByLanding } from '@/lib/leave-by-campaign';
import {
  ANALYTICS_PREFERENCE_KEY,
  readAnalyticsPreference,
  setAnalyticsPageContext,
} from '@/lib/analytics';
import {
  ANALYTICS_ID,
  ANALYTICS_ORIGIN,
  ANALYTICS_READY_EVENT,
  publicAnalyticsPath,
  socialLanding,
} from '@/lib/analytics-policy';
export default function ProductionServices() {
  const path = usePathname();
  const disabledBySite = useRef(false);
  const navigation = useRef<{
    path: string | null;
    context: ReturnType<typeof setAnalyticsPageContext>;
    viewed: boolean;
  } | null>(null);
  useEffect(() => {
    if (location.origin !== ANALYTICS_ORIGIN) return;
    // The privacy page needs Google's regional controls even though it has no ad slot.
    if (path === '/privacy') loadAdSense();
    const publicPath = publicAnalyticsPath(path);
    if (!navigation.current || navigation.current.path !== publicPath) {
      const previous = navigation.current;
      // An excluded route breaks the public path sequence without becoming a referrer.
      const referrer = previous
        ? previous.path
          ? ANALYTICS_ORIGIN + previous.path
          : ''
        : document.referrer;
      navigation.current = {
        path: publicPath,
        context: setAnalyticsPageContext(path, referrer),
        viewed: false,
      };
    }
    const visit = navigation.current;
    function sync() {
      const preference = readAnalyticsPreference();
      const accepted = preference === 'accepted';
      const context = visit.context;
      const disableKey = `ga-disable-${ANALYTICS_ID}`;
      try {
        if (preference === 'essential' || !context) {
          if (!Reflect.get(window, disableKey)) {
            Reflect.set(window, disableKey, true);
            disabledBySite.current = true;
          }
          window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
          return;
        }
        if (disabledBySite.current) {
          Reflect.set(window, disableKey, false);
          disabledBySite.current = false;
        }
        if (Reflect.get(window, disableKey)) return;
        window.dataLayer ||= [];
        // The Google tag consumes the arguments object queued by its standard snippet.
        window.gtag ||= function () {
          window.dataLayer!.push(arguments);
        };
        const firstLoad = !document.getElementById('ke-ga');
        if (firstLoad)
          window.gtag('consent', 'default', {
            analytics_storage: 'denied',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied',
          });
        // Set defaults before loading GA so automatic events cannot inherit a
        // private query/hash or a sign-in callback referrer.
        window.gtag('set', context);
        if (accepted || !firstLoad)
          window.gtag('consent', 'update', { analytics_storage: accepted ? 'granted' : 'denied' });
        if (firstLoad) {
          const script = document.createElement('script');
          script.id = 'ke-ga';
          script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ANALYTICS_ID;
          script.async = true;
          script.referrerPolicy = 'no-referrer';
          document.head.append(script);
          window.gtag('js', new Date());
          window.gtag('config', ANALYTICS_ID, {
            ...context,
            send_page_view: false,
            allow_google_signals: false,
            allow_ad_personalization_signals: false,
          });
        }
        if (!visit.viewed) {
          const campaign = location.search
            ? leaveByLanding(context.page_path, location.search) ??
              debutLanding(context.page_path, location.search) ??
              (accepted ? playLanding(context.page_path, location.search) : undefined) ??
              fieldLanding(context.page_path, location.search) ??
              socialLanding(
                location.search,
                document.querySelector<HTMLElement>('header[data-campaign-id]')?.dataset.campaignId,
              )
            : undefined;
          window.gtag('event', 'page_view', {
            ...context,
            ...campaign,
            page_title: document.title,
          });
          visit.viewed = true;
        }
        if (accepted) window.dispatchEvent(new Event(ANALYTICS_READY_EVENT));
      } catch {
        /* Analytics failure cannot block the traveler task. */
      }
    }
    sync();
    function onStorage(event: StorageEvent) {
      if (event.key === ANALYTICS_PREFERENCE_KEY || event.key === null) sync();
    }
    window.addEventListener('storage', onStorage);
    window.addEventListener('ke-consent-change', sync);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('ke-consent-change', sync);
    };
  }, [path]);
  return null;
}
