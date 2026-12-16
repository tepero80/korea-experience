'use client';

import { useEdition } from '@/components/localized/Edition';
import { track } from '@/lib/analytics';
import type { DiscoveryEvent } from '@/lib/analytics-policy';

export default function DiscoveryLink({
  href,
  event,
  className,
  children,
}: {
  href: string;
  event: DiscoveryEvent;
  className?: string;
  children: React.ReactNode;
}) {
  const { link } = useEdition();
  const target = link(href);
  // Keep both sides of a fragment journey in native browser history.
  return (
    <a
      href={target.href}
      hrefLang={target.englishFallback ? 'en' : undefined}
      className={className}
      onClick={() => track(event)}
    >
      {children}
    </a>
  );
}
