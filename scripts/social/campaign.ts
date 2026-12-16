import { channels, socialLink, type SocialSource } from '../../lib/social-link';
import {
  activeCampaigns,
  readSocialQueue,
  SocialError,
  type SocialEntry,
} from '../../lib/social-queue';
import { getAllPosts, getPostBySlug, type PostMetadata } from '../../lib/posts';
import { guideHeroPhotograph, mediaFor, type EditorialMedia } from '../../lib/media';

export const origin = 'https://koreaexperience.com';
export const directory = '.private/social';
export { manifest } from '../../lib/social-queue';
export { channels, SocialError };
export type Channel = SocialSource;

export interface Campaign {
  guide: PostMetadata;
  photo: EditorialMedia;
  card: string;
  title: string;
  tip?: string;
  posts: CampaignPost[];
}

export interface CampaignPost {
  guideId: string;
  contentId: string;
  version: number;
  channel: Channel;
  dueAt: string;
  url: string;
  text: string;
}

export function cardDescription({ tip, guide, photo }: Campaign) {
  return tip || (photo.src === guide.image && guide.editorial?.cardImageLabel) || photo.alt;
}

export function cardAltText(campaign: Campaign) {
  const lines = [campaign.title, cardDescription(campaign), campaign.photo.alt];
  return [...new Set(lines.map((line) => line.trim()))]
    .map((line) => (/[.!?]$/.test(line) ? line : line + '.'))
    .join(' ');
}

function validCopy(value: string) {
  return typeof value === 'string' && value.trim() && !/https?:\/\/|www\./i.test(value);
}

export function creditLine(photo: EditorialMedia) {
  const { author, license, sourceLabel } = photo.credit;
  return ['Photo by ' + author, photo.capturedAt?.slice(0, 4), license, sourceLabel]
    .filter(Boolean)
    .join(' · ');
}

function prepare(entry: SocialEntry, guide?: PostMetadata): Campaign {
  if (entry.approved !== true || entry.rightsApproved !== true)
    throw new SocialError('Missing copy or photo rights approval.');
  if (
    !guide?.indexable ||
    !guide.editorial?.shareFacts.length ||
    !guide.editorial.sources.length ||
    !/^[a-z0-9-]+$/.test(guide.slug)
  )
    throw new SocialError('A reviewed English guide with evidence and share facts is required.');
  const hero = guideHeroPhotograph(guide.editorial.heroMediaId, guide.image);
  if (!hero || hero.id !== entry.heroMediaId || hero.id !== guide.editorial.heroMediaId)
    throw new SocialError('The reviewed guide hero changed.');
  const photo = entry.photoMediaId === undefined ? hero : mediaFor(entry.photoMediaId);
  if (
    !photo ||
    !guideHeroPhotograph(photo.id, photo.src) ||
    !photo.alt ||
    !photo.originalHash ||
    !photo.originalId ||
    !/^(CC0( 1\.0)?|CC BY(-SA)? (2\.[05]|[34]\.0)( KR| Korea| \(also KOGL Type 1\))?|KOGL Type 1|Public domain( \(author dedication\))?)$/.test(
      photo.credit.license ?? '',
    )
  )
    throw new SocialError('Check the registered photograph, attribution and reuse rights.');
  if (
    photo !== hero &&
    !guide.editorial.gallery?.some((g) => g.src === photo.src) &&
    !getPostBySlug(guide.slug)?.content.includes('<GuidePhoto id="' + photo.id + '"')
  )
    throw new SocialError('The selected social photo is not in this guide.');
  if (
    typeof entry.contentId !== 'string' ||
    !/^[a-z0-9-]{1,64}$/.test(entry.contentId) ||
    !Number.isSafeInteger(entry.version) ||
    entry.version < 1
  )
    throw new SocialError('Invalid campaign content ID or version.');
  const title = entry.title ?? guide.title;
  if (
    !validCopy(title) ||
    (entry.tip !== undefined && (!validCopy(entry.tip) || entry.tip.length > 95)) ||
    title.length > 100 ||
    !channels.every((c) => validCopy(entry[c])) ||
    new Set(channels.map((c) => entry[c].trim().toLowerCase())).size !== channels.length
  )
    throw new SocialError(
      'Use a short title and distinct reviewed copy without links for each channel.',
    );

  const credit =
    creditLine(photo) +
    '\nAdapted for this card. Source and terms ' +
    origin +
    '/image-credits#' +
    photo.id;
  const utcHour = { pinterest: 4, instagram: 11, threads: 23 };
  const posts = channels.map((channel) => {
    const link = socialLink(guide.slug, entry.contentId, channel);
    const text = [
      entry[channel].trim(),
      channel === 'instagram' && 'Find this guide through the link in our bio.',
      channel !== 'pinterest' && link,
      channel !== 'threads' && credit,
    ]
      .filter(Boolean)
      .join('\n\n');
    if (text.length > (channel === 'instagram' ? 2200 : 500))
      throw new SocialError('Shorten the ' + channel + ' copy to fit with attribution and links.');
    return {
      guideId: guide.id,
      contentId: entry.contentId,
      version: entry.version,
      channel,
      text,
      url: link,
      dueAt: new Date(Date.parse(entry.day) + utcHour[channel] * 3600000).toISOString(),
    };
  });
  const card = directory + '/' + entry.contentId + '-v' + entry.version + '.jpg';
  return { guide, photo, card, title, tip: entry.tip, posts };
}

export function campaigns(): Campaign[] {
  const entries = activeCampaigns(readSocialQueue());
  if (!entries.length) return [];
  const posts = new Map(getAllPosts().map((guide) => [guide.slug, guide]));
  const selected = entries.map((entry) => prepare(entry, posts.get(entry.slug)));
  if (
    new Set(selected.map((c) => c.guide.id)).size !== selected.length ||
    new Set(selected.map((c) => c.posts[0].contentId)).size !== selected.length
  )
    throw new SocialError('Include each guide and campaign content ID once in the active queue.');
  return selected.sort((a, b) => a.posts[0].dueAt.localeCompare(b.posts[0].dueAt));
}
