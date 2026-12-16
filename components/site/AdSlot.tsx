'use client';
import { useEffect, useRef, useState } from 'react';
import config from '@/data/ad-config.json';
import type { Placement } from '@/lib/placements';
declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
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
    if (!placement || location.origin !== 'https://koreaexperience.com') return;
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
  return slot ? <ResponsiveAd key={slot} slot={slot} /> : null;
}

function ResponsiveAd({ slot }: { slot: string }) {
  const ref = useRef<HTMLModElement>(null);
  const [production, setProduction] = useState(false);
  useEffect(() => {
    setProduction(location.origin === 'https://koreaexperience.com');
    if (
      !config.enabled ||
      !config.cmpVerified ||
      !production ||
      !slot ||
      location.origin !== 'https://koreaexperience.com'
    )
      return;
    try {
      (window.adsbygoogle ||= []).push({});
    } catch {
      /* Ad blocking must not break the guide. */
    }
  }, [slot, production]);
  if (!production || !config.enabled || !config.cmpVerified || !slot) return null;
  return (
    <aside className="ad-slot no-print" aria-label="Advertisement">
      <span>Advertisement</span>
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
