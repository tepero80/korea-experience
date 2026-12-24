'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEdition } from '@/components/localized/Edition';
import { consentCopy } from '@/data/localization/consent';
import { ANALYTICS_ORIGIN, socialLanding } from '@/lib/analytics-policy';
import { isLocalizedLocale } from '@/lib/i18n';
import { PRACTICAL_TOOLS } from '@/lib/constants';
import config from '@/data/ad-config.json';
import type { Placement } from '@/lib/placements';
declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

function safeAdLocation() {
  if (location.origin !== ANALYTICS_ORIGIN || !config.enabled || !config.cmpVerified) return false;
  const params = new URLSearchParams(location.search);
  if (
    location.pathname === '/privacy' &&
    location.search === '?fc=alwaysshow&fctype=gdpr' &&
    !location.hash
  )
    return true;
  if (params.size === 1 && isLocalizedLocale(params.get('lang') ?? '')) params.delete('lang');
  if (params.size) {
    const id = document.querySelector<HTMLElement>('header[data-campaign-id]')?.dataset.campaignId;
    if (params.size !== 4 || !socialLanding(location.search, id)) return false;
  }
  if (!location.hash) return true;
  try {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id.length > 256 || /[=/?&#]/.test(id)) return false;
    const target = document.getElementById(id);
    return (
      !!target &&
      (/^[a-z][a-z0-9-]{0,69}$/.test(id) || target.matches('.article-body :is(h2,h3,h4)'))
    );
  } catch {
    return false;
  }
}

export function loadAdSense() {
  if (!safeAdLocation() || document.getElementById('ke-adsense')) return;
  const ads = document.createElement('script');
  ads.id = 'ke-adsense';
  ads.async = true;
  ads.crossOrigin = 'anonymous';
  ads.src =
    'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + config.publisher;
  ads.onerror = () => document.documentElement.setAttribute('data-ke-ad-blocked', '');
  document.head.append(ads);
}

export function EditionAd() {
  const { sitePath } = useEdition();
  // An account itinerary consumes and removes the URL fragment before effects settle.
  if (sitePath === '/tools/itinerary') return null;
  if (
    !['/', '/about', '/editorial-policy', '/destinations', '/tools'].includes(sitePath) &&
    !/^\/destinations\/[a-z0-9-]+$/.test(sitePath) &&
    !PRACTICAL_TOOLS.some((tool) => tool.href === sitePath)
  )
    return null;
  return (
    <div className="wrap">
      <AdSlot key={sitePath} />
    </div>
  );
}
export default function AdSlot({
  placement,
  inline = false,
}: {
  placement?: Placement | null;
  inline?: boolean;
}) {
  const [today, setToday] = useState('');
  useEffect(() => {
    if (!placement || location.origin !== ANALYTICS_ORIGIN) return;
    let timer: number;
    function update() {
      const korea = new Date(Date.now() + 9 * 3600000);
      setToday(korea.toISOString().slice(0, 10));
      korea.setUTCHours(24, 0, 0, 0);
      timer = window.setTimeout(update, korea.getTime() - Date.now() - 9 * 3600000 + 100);
    }
    update();
    return () => window.clearTimeout(timer);
  }, [placement]);
  if (placement && !today) return null;
  const active = placement && today >= placement.start && today <= placement.end ? placement : null;
  if (active?.kind === 'sponsor') {
    return (
      <aside className="sponsor-offer no-print" aria-label="Advertisement">
        <span>Sponsored by {active.name}</span>
        <strong>{active.headline}</strong>
        <p>{active.description}</p>
        <a rel="sponsored noopener noreferrer" href={active.href}>
          {active.cta} ↗
        </a>
      </aside>
    );
  }
  if ((inline && !active) || (!inline && active?.kind === 'move')) return null;
  const slot = inline && active?.kind === 'second' ? active.secondSlot : config.articleSlot;
  return slot ? (
    <Suspense fallback={null}>
      <ResponsiveAd key={slot} slot={slot} />
    </Suspense>
  ) : null;
}

function ResponsiveAd({ slot }: { slot: string }) {
  const { locale } = useEdition();
  const label = consentCopy(locale)('advertisement');
  const path = usePathname();
  const query = useSearchParams().toString();
  const [eligible, setEligible] = useState(false);
  const requested = useRef<HTMLModElement | null>(null);
  const ref = useRef<HTMLModElement>(null);
  useEffect(() => {
    const sync = () => setEligible(safeAdLocation());
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [path, query]);
  useEffect(() => {
    const unit = ref.current;
    const container = unit?.parentElement;
    if (!eligible || !unit || !container || requested.current === unit || !safeAdLocation()) return;
    // Keep the consent controls available before the reader reaches the placement.
    loadAdSense();
    const margin = 480;
    let observer: IntersectionObserver | undefined;
    function stop() {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', requestIfNear);
      window.removeEventListener('scroll', requestIfNear);
      window.removeEventListener('resize', requestIfNear);
    }
    const requestIfNear = () => {
      if (
        document.visibilityState !== 'visible' ||
        !unit.isConnected ||
        ref.current !== unit ||
        requested.current === unit ||
        !safeAdLocation()
      )
        return;
      const box = container.getBoundingClientRect();
      if (
        !box.width ||
        !box.height ||
        box.top > window.innerHeight + margin ||
        box.bottom < -margin
      )
        return;
      stop();
      requested.current = unit;
      try {
        (window.adsbygoogle ||= []).push({});
      } catch {
        /* Ad blocking must not break the guide. */
      }
    };
    document.addEventListener('visibilitychange', requestIfNear);
    if (typeof IntersectionObserver === 'function') {
      observer = new IntersectionObserver(requestIfNear, { rootMargin: margin + 'px 0px' });
      observer.observe(container);
    } else {
      window.addEventListener('scroll', requestIfNear, { passive: true });
      window.addEventListener('resize', requestIfNear);
      requestIfNear();
    }
    return stop;
  }, [eligible, path]);
  if (!eligible) return null;
  return (
    <aside className="ad-slot no-print" aria-label={label}>
      <span>{label}</span>
      <ins
        ref={ref}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={config.publisher}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
