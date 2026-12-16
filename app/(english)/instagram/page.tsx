import type { Metadata } from 'next';
import { activeCampaigns, socialQueue } from '@/lib/social-queue';
import { getPostBySlug } from '@/lib/posts';
import { mediaFor } from '@/lib/media';
import { socialLink } from '@/lib/social-link';
import GuideLinks from './GuideLinks';

export const metadata: Metadata = {
  title: 'Guides from Instagram',
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://koreaexperience.com/instagram' },
};

export default function InstagramGuides() {
  const links = activeCampaigns(socialQueue)
    .flatMap((entry) => {
      const post = getPostBySlug(entry.slug);
      const photo = mediaFor(entry.photoMediaId ?? entry.heroMediaId);
      if (entry.approved !== true || entry.rightsApproved !== true || !post?.indexable || !photo)
        return [];
      return [
        {
          title: entry.title ?? post.title,
          href: socialLink(entry.slug, entry.contentId, 'instagram'),
          day: entry.day,
          expires: entry.expires,
          image: photo.src,
          credit: photo.id,
        },
      ];
    })
    .sort((a, b) => b.day.localeCompare(a.day));
  return (
    <div className="wrap document-page">
      <p className="eyebrow">Korea Experience · Instagram</p>
      <h1 className="section-title">Find a travel guide</h1>
      <GuideLinks links={links} />
      <nav className="button-row" aria-label="More travel ideas">
        <a href="/tools/trip-finder" className="button">
          Find my day in Korea
        </a>
        <a href="/blog" className="button button-light">
          All guides
        </a>
      </nav>
    </div>
  );
}
