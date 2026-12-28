import { EditionLink } from '@/components/localized/Edition';
import { ControlText } from '@/components/localized/Reading';
import type { Metadata } from 'next';
import { activeCampaigns, socialQueue } from '@/lib/social-queue';
import { getPostBySlug } from '@/lib/posts';
import { mediaFor } from '@/lib/media';
import { socialLink } from '@/lib/social-link';
import GuideLinks from './GuideLinks';
import { debutLink } from '@/lib/debut-campaign';
import { leaveByLink } from '@/lib/leave-by-campaign';
import Icon from '@/components/site/Icon';
import styles from './links.module.css';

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
          tip: entry.tip,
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
    <div className={`wrap document-page ${styles.paper}`}>
      <header className={styles.heading}>
        <p className="eyebrow">Korea Experience · Instagram</p>
        <h1>Find a travel guide</h1>
      </header>
      <a className={styles.calculator} href={debutLink('instagram')}>
        <Icon name="share" />
        <span>
          <strong>Your K-pop debut</strong>
          <span>Make a stage pass in five taps and invite a friend to your group.</span>
        </span>
        <Icon name="next" />
      </a>
      <EditionLink className={styles.calculator} href="/play">
        <Icon name="arrow" />
        <span><strong>Play Korea · 300 challenges</strong><span>Find the code on your Reel and compare results with a friend.</span></span>
        <Icon name="next" />
      </EditionLink>
      <a className={styles.calculator} href={leaveByLink('instagram')}>
        <Icon name="clock" />
        <span>
          <strong>When should I leave?</strong>
          <span>Calculate a time for Incheon Airport or your last ride.</span>
        </span>
        <Icon name="next" />
      </a>
      <GuideLinks links={links} />
      <nav className="button-row" aria-label="More travel ideas">
        <EditionLink href="/tools/trip-finder" className="button">
          <ControlText name="findTrip" />
        </EditionLink>
        <EditionLink href="/blog" className="button button-light">
          <ControlText name="allGuides" />
        </EditionLink>
      </nav>
    </div>
  );
}
