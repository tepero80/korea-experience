import { normalizeSearch } from '@/lib/guide-search';

export type SearchableGuide = { slug: string; href: string; title: string; excerpt: string };

export function filterLocalizedGuides<T extends SearchableGuide>(guides: T[], query: string): T[] {
  const terms = normalizeSearch(query).trim().split(/\s+/u).filter(Boolean);
  return guides.filter((guide) => {
    const index = normalizeSearch(`${guide.title} ${guide.excerpt}`);
    return terms.every((term) => index.includes(term));
  });
}
