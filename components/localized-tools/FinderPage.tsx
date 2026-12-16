import Link from 'next/link';
import TripFinder from '@/components/site/TripFinder';
import ToolMeasurement from '@/components/site/ToolMeasurement';
import { getDestinations } from '@/lib/destinations';
import { guideHeroPhotograph } from '@/lib/media';
import { localizedToolMetadata } from './labels';
import { getLocalizedGuide, isLocalizationPreview } from '@/lib/localized-content';
import { localePath, type Locale } from '@/lib/i18n';
import { destinationCopy, isLocalizedDestinationId } from '@/data/localization/destinations';
import { finderCopy } from '@/data/localization/finder';
import { finderGuideText } from './finder-guide';
import { navCopy } from '@/data/localization/navigation';
import { tripFinderGuides } from '@/lib/trip-finder';

export default function FinderPage({ locale }: { locale: Locale }) {
  const nav = navCopy(locale);
  const t = finderCopy(locale);
  const { title } = localizedToolMetadata(locale, 'trip-finder');
  const preview = isLocalizationPreview();
  const destinations = getDestinations().filter((destination) => destination.indexable);
  const guides = Object.fromEntries(
    tripFinderGuides.map((slug) => {
      const region = destinations.find((d) => d.posts.some((post) => post.slug === slug));
      const post = region?.posts.find((p) => p.slug === slug);
      const photo = guideHeroPhotograph(post?.editorial?.heroMediaId, post?.image);
      if (!region || !post?.editorial?.placeIds.length || !photo)
        throw Error(
          `Trip Finder needs a published destination, mapped guide and photo for ${slug}`,
        );
      const translation = locale === 'en' ? null : getLocalizedGuide(locale, slug);
      const destination =
        locale !== 'en' && isLocalizedDestinationId(region.id)
          ? destinationCopy[region.id][locale].name
          : locale === 'ko'
            ? region.nameKo.split('·')[0]
            : region.name;
      const { id, src, srcSet, width, height, alt, focal } = photo;
      return [
        slug,
        {
          region: region.id,
          destination,
          ...finderGuideText(
            locale,
            { title: post.title, answer: post.editorial.answer },
            translation,
            preview,
          ),
          photo: { id, src, srcSet, width, height, alt, focal },
        },
      ] as const;
    }),
  );
  return (
    <div className="wrap tool-page">
      <nav className="breadcrumbs" aria-label={nav('breadcrumb')}>
        <Link href={localePath(locale, '/tools')}>{nav('tools')}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{title}</span>
      </nav>
      <h1 className="section-title">{title}</h1>
      <ToolMeasurement tool="trip-finder" className="tool-workspace">
        <TripFinder guides={guides} />
      </ToolMeasurement>
      <aside className="tool-footnote">
        <Link href={localePath(locale, '/destinations')}>{t('all')}</Link> ·{' '}
        <Link href={localePath(locale, '/tools/itinerary')}>{t('board')}</Link>
      </aside>
    </div>
  );
}
