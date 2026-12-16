import Link from 'next/link';
import TripFinder from '@/components/site/TripFinder';
import ToolMeasurement from '@/components/site/ToolMeasurement';
import { getDestinations } from '@/lib/destinations';
import { guideHeroPhotograph } from '@/lib/media';
import { toolMetadata } from '@/lib/seo';
import { toolPreviewFor } from '@/lib/tool-preview';
import { tripFinderGuides } from '@/lib/trip-finder';

const tool = toolPreviewFor('trip-finder')!;
export const metadata = toolMetadata(tool);

export default function TripFinderPage() {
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
      const { id, src, srcSet, width, height, alt, focal } = photo;
      return [
        slug,
        {
          region: region.id,
          destination: region.name,
          title: post.title,
          answer: post.editorial.answer,
          photo: { id, src, srcSet, width, height, alt, focal },
        },
      ];
    }),
  );
  return (
    <div className="wrap tool-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/tools">Travel tools</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{tool.title}</span>
      </nav>
      <h1 className="section-title">{tool.title}</h1>
      <ToolMeasurement tool={tool.slug} className="tool-workspace">
        <TripFinder guides={guides} />
      </ToolMeasurement>
      <aside className="tool-footnote">
        <Link href="/destinations">Browse all destinations</Link> or{' '}
        <Link href="/tools/itinerary">open your trip board</Link> to set your own times.
      </aside>
    </div>
  );
}
