import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { HOME_DESCRIPTION, HOME_FEATURE, HOME_TITLE } from './home-feature';
import { mediaFor, mediaForSource } from './media';
import type { PostMetadata } from './posts';
import type { ToolPreview } from './tool-preview';

export type PagePreview = Pick<
  PostMetadata,
  'slug' | 'title' | 'excerpt' | 'category' | 'checkedAt' | 'image' | 'editorial'
> & { href?: string; photoLabel?: string };

export function sitePreviews(): PagePreview[] {
  const feature = mediaFor(HOME_FEATURE.photoId);
  const directory = mediaFor('jeonju-hanok-rooftops-overview');
  if (feature?.credit.kind !== 'photograph' || directory?.credit.kind !== 'photograph')
    throw Error('The home and destination previews need registered photographs.');
  return [
    {
      slug: 'korea-experience',
      href: '/',
      title: HOME_TITLE,
      category: 'Travel guides, maps & trip planner',
      excerpt: HOME_DESCRIPTION,
      image: feature.src,
      photoLabel: HOME_FEATURE.place,
    },
    {
      slug: 'korea-travel-destinations',
      href: '/destinations',
      title: 'Where to go in Korea',
      category: 'Destinations',
      excerpt: 'Choose an area, then plan your arrival, where to stay and what fits in a day.',
      image: directory.src,
      photoLabel: 'Jeonju Hanok Village',
    },
  ];
}

export const previewStamp = fs.readFileSync('public/brand/postage.webp');
// Keep the generator and the bundled print faces in sync with the committed JPEGs.
const template = createHash('sha256')
  .update(fs.readFileSync('scripts/generate-cards.ts', 'utf8').replace(/\r\n/g, '\n'))
  .update(fs.readFileSync('public/fonts/manrope-latin.ttf'))
  .update(fs.readFileSync('public/fonts/source-sans-3-latin.ttf'))
  .digest('hex');

function fingerprint(content: unknown, stamp: Buffer) {
  return createHash('sha256')
    .update(template)
    .update(stamp)
    .update(JSON.stringify(content))
    .digest('hex');
}

export function toolCardFingerprint(tool: ToolPreview, stamp: Buffer) {
  return fingerprint(tool, stamp);
}

export function cardFingerprint(post: PagePreview, stamp: Buffer) {
  const asset = mediaForSource(post.image);
  const imageHash = post.image
    ? createHash('sha256')
        .update(fs.readFileSync('public' + post.image))
        .digest('hex')
    : undefined;
  return fingerprint(
    {
      slug: post.slug,
      href: post.href,
      title: post.title,
      excerpt: post.excerpt,
      category: post.category,
      checkedAt: post.checkedAt,
      image: post.image,
      imageHash,
      conditions: post.editorial?.conditions,
      shareFacts: post.editorial?.shareFacts,
      cardImageLabel: post.photoLabel ?? post.editorial?.cardImageLabel,
      cardImageCrop: post.editorial?.cardImageCrop,
      credit: post.editorial?.imageCredit,
      mediaId: asset?.id,
      mediaCredit: asset?.credit,
    },
    stamp,
  );
}
