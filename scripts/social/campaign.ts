import fs from 'node:fs';
import sharp from 'sharp';
import { getAllPosts, getPostBySlug, type PostMetadata } from '../../lib/posts';
import { guideHeroPhotograph, mediaFor, type EditorialMedia } from '../../lib/media';

export const origin = 'https://koreaexperience.com';
export const directory = '.private/social';
export const manifest = 'data/social-queue.json';
export const channels = ['pinterest', 'instagram', 'threads'] as const;
export type Channel = (typeof channels)[number];
export class SocialError extends Error {}

interface Entry extends Record<Channel, string> {
  slug: string;
  contentId: string;
  version: number;
  day: string;
  expires: string;
  title?: string;
  approved: boolean;
  rightsApproved: boolean;
  heroMediaId: string;
  photoMediaId?: string;
}

export interface Campaign {
  guide: PostMetadata;
  photo: EditorialMedia;
  card: string;
  title: string;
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

function validDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

function validCopy(value: string) {
  return typeof value === 'string' && value.trim() && !/https?:\/\/|www\./i.test(value);
}

function creditLine(photo: EditorialMedia) {
  const { author, license, sourceLabel } = photo.credit;
  return ['Photo by ' + author, photo.capturedAt?.slice(0, 4), license, sourceLabel]
    .filter(Boolean)
    .join(' · ');
}

function prepare(entry: Entry, guide?: PostMetadata): Campaign {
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
  if (!validDate(entry.day) || !validDate(entry.expires) || entry.expires <= entry.day)
    throw new SocialError('Check the posting day and expiry through the following day in Korea.');
  const title = entry.title ?? guide.title;
  if (
    !validCopy(title) ||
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
  // In Korea these UTC hours are 13:00, 20:00 and 08:00 the next day.
  const utcHour = { pinterest: 4, instagram: 11, threads: 23 };
  const posts = channels.map((channel) => {
    const link = new URL('/blog/' + guide.slug, origin);
    link.search = new URLSearchParams({
      utm_source: channel,
      utm_medium: 'social',
      utm_campaign: 'ke90',
      utm_content: entry.contentId,
    }).toString();
    const text = [
      entry[channel].trim(),
      channel !== 'pinterest' && link.href,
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
      url: link.href,
      dueAt: new Date(Date.parse(entry.day) + utcHour[channel] * 3600000).toISOString(),
    };
  });
  const card = directory + '/' + entry.contentId + '-v' + entry.version + '.jpg';
  return { guide, photo, card, title, posts };
}

export function campaigns(): Campaign[] {
  if (!fs.existsSync(manifest)) return [];
  const entries: Entry[] = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  if (!Array.isArray(entries)) throw new SocialError('Expected a social queue array.');
  const posts = new Map(getAllPosts().map((guide) => [guide.slug, guide]));
  const selected = entries
    .filter(
      (entry) =>
        !validDate(entry.expires) ||
        Date.parse(entry.expires + 'T23:59:59.999+09:00') >= Date.now(),
    )
    .map((entry) => prepare(entry, posts.get(entry.slug)));
  if (
    new Set(selected.map((c) => c.guide.id)).size !== selected.length ||
    new Set(selected.map((c) => c.posts[0].contentId)).size !== selected.length
  )
    throw new SocialError('Include each guide and campaign content ID once in the active queue.');
  return selected.sort((a, b) => a.posts[0].dueAt.localeCompare(b.posts[0].dueAt));
}

async function label(value: string, size: number, color: string, maxHeight: number, bold = false) {
  const escaped = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const { data, info } = await sharp({
    text: {
      text:
        '<span foreground="' +
        color +
        '" weight="' +
        (bold ? 700 : 400) +
        '">' +
        escaped +
        '</span>',
      font: (bold ? 'KE Traveler Display ' : 'KE Traveler Sans ') + size,
      fontfile: 'public/fonts/' + (bold ? 'manrope' : 'source-sans-3') + '-latin.ttf',
      width: 960,
      rgba: true,
      spacing: 6,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  if (info.height > maxHeight)
    throw new SocialError('Shorten the card title or check the credit layout.');
  return data;
}

export async function renderCard({ guide, photo, card, title }: Campaign) {
  const crop = photo.src === guide.image ? guide.editorial?.cardImageCrop : undefined;
  const image = await sharp('public' + photo.src)
    .resize(1080, 750, {
      fit: crop === 'contain' || photo.height > photo.width ? 'contain' : 'cover',
      position: crop === 'contain' ? undefined : crop,
      background: '#28241f',
    })
    .png()
    .toBuffer();
  const heading = title.replace(/\b(in|at|to|for|near) (\S+)$/i, '$1\u00a0$2');
  const description = (photo.src === guide.image && guide.editorial?.cardImageLabel) || photo.alt;
  const headingImage = await label(heading, 76, '#28241f', 270, true);
  const headingHeight = (await sharp(headingImage).metadata()).height!;
  const caption =
    headingHeight <= 180 && description.length <= 95
      ? [{ input: await label(description, 33, '#67594c', 88), left: 60, top: 1074 }]
      : [];
  const bytes = await sharp({
    create: { width: 1080, height: 1350, channels: 3, background: '#faf6ed' },
  })
    .composite([
      { input: image, left: 0, top: 0 },
      { input: await label('KOREA EXPERIENCE', 32, '#963e2c', 50, true), left: 60, top: 802 },
      { input: headingImage, left: 60, top: 868 },
      ...caption,
      { input: await label(creditLine(photo), 25, '#67594c', 70), left: 60, top: 1187 },
      {
        input: await label('koreaexperience.com/image-credits#' + photo.id, 22, '#67594c', 60),
        left: 60,
        top: 1265,
      },
    ])
    .jpeg({ quality: 90 })
    .toBuffer();
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  fs.writeFileSync(card, bytes, { mode: 0o600 });
  return bytes;
}
