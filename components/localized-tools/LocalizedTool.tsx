import type { LocalizedLocale } from '@/lib/i18n';
import type { LocalizedToolSlug } from '@/lib/localized-content';
import { PLACES } from '@/lib/editorial';
import TravelTool from '@/components/site/TravelTool';
import FinderPage from './FinderPage';
import { localizedToolMetadata } from './labels';

export default function LocalizedTool({
  locale,
  slug,
}: {
  locale: LocalizedLocale;
  slug: LocalizedToolSlug;
}) {
  if (slug === 'trip-finder') return <FinderPage locale={locale} />;
  const places =
    slug === 'rainy-day'
      ? PLACES.filter((p) =>
          ['seoul-craft-museum', 'national-museum-korea', 'gwangjang-market'].includes(p.id),
        )
      : [];
  return (
    <TravelTool
      {...localizedToolMetadata(locale, slug)}
      locale={locale}
      slug={slug}
      places={places}
    />
  );
}
