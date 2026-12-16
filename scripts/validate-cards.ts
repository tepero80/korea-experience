import fs from 'node:fs';
import sharp from 'sharp';
import { getLaunchGuides } from '../lib/posts';
import {
  cardFingerprint,
  previewStamp,
  sitePreviews,
  toolCardFingerprint,
} from '../lib/card-fingerprint';
import { TOOL_PREVIEWS, toolPreviewImage } from '../lib/tool-preview';
import cards from '../data/card-credits.json';
import toolCards from '../data/tool-card-credits.json';

type Card = { src: string; fingerprint: string };

async function verify(card: Card | undefined, src: string, fingerprint: string) {
  if (
    !card ||
    card.src !== src ||
    card.fingerprint !== fingerprint ||
    !fs.existsSync('public' + src)
  )
    throw Error(
      `Stale/missing preview card: ${src}. Run npm run generate:cards, inspect the card and commit the asset.`,
    );
  const { width, height } = await sharp('public' + src).metadata();
  if (width !== 1200 || height !== 630) throw Error('Invalid card dimensions: ' + src);
}

async function main() {
  for (const page of [...sitePreviews(), ...getLaunchGuides()]) {
    await verify(
      (cards as Record<string, Card>)[page.slug],
      `/images/cards/${page.slug}.jpg`,
      cardFingerprint(page, previewStamp),
    );
  }
  for (const tool of TOOL_PREVIEWS) {
    await verify(
      (toolCards as Record<string, Card>)[tool.slug],
      toolPreviewImage(tool),
      toolCardFingerprint(tool, previewStamp),
    );
  }
  console.log(
    'Site, guide and tool preview cards match reviewed metadata and 1200×630 dimensions.',
  );
}
void main();
