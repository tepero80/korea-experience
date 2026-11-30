import type { LocalizedLocale } from '@/lib/i18n';
import TravelTool from '@/components/site/TravelTool';
import { toolCopy } from './copy';

export type LocalizedToolSlug = 'transit-pass' | 'trip-budget' | 'itinerary';

export function localizedToolMetadata(locale: LocalizedLocale, slug: LocalizedToolSlug) {
  const t = toolCopy(locale);
  switch (slug) {
    case 'transit-pass':
      return { title: t('transitTitle'), description: t('transitDescription') };
    case 'trip-budget':
      return { title: t('budgetTitle'), description: t('budgetDescription') };
    case 'itinerary':
      return { title: t('itineraryTitle'), description: t('itineraryDescription') };
  }
}

export default function LocalizedTool({
  locale,
  slug,
}: {
  locale: LocalizedLocale;
  slug: LocalizedToolSlug;
}) {
  return (
    <TravelTool {...localizedToolMetadata(locale, slug)} locale={locale} slug={slug} places={[]} />
  );
}
