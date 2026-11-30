'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { SITE_CONFIG } from '@/lib/constants';
import { shareCardUrl } from '@/lib/share-card-url';

export default function ToolLanguageLink({ href, tag, children }: {
  href: string;
  tag: string;
  children: ReactNode;
}) {
  const [search, setSearch] = useState('');
  useEffect(() => {
    try {
      const validated = shareCardUrl(SITE_CONFIG.url + href + window.location.search);
      setSearch(new URL(validated).search);
    } catch {
      setSearch('');
    }
  }, [href]);

  return <Link href={href + search} hrefLang={tag}>{children}</Link>;
}
