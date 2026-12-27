import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import sharp, { type OverlayOptions } from 'sharp';
import {
  cardFingerprint,
  type PagePreview,
  previewStamp,
  sitePreviews,
  toolCardFingerprint,
} from '../lib/card-fingerprint';
import { mediaForSource, type EditorialMedia } from '../lib/media';
import { getLaunchGuides } from '../lib/posts';
import { culturePaths } from '../lib/culture-tools';
import { TOOL_PREVIEWS, toolPreviewFor, toolPreviewImage } from '../lib/tool-preview';

const blue = '#133f9f';
const red = '#b6300b';
const night = '#132c50';
const sky = '#d8ebf8';
const paper = '#fffcef';

type PrintText = { input: Buffer; height: number };

// Measure the ink before placing the next line. The artwork never clips a long title or credit.
async function text(
  value: string,
  width: number,
  maxHeight: number,
  size: number,
  color: string,
  face: 'display' | 'bold' | 'body' = 'body',
  minimum = size,
): Promise<PrintText> {
  const escaped = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const display = face === 'display';
  const { data, info } = await sharp({
    text: {
      text: `<span foreground="${color}" weight="${face === 'body' ? 400 : 700}">${escaped}</span>`,
      font: `${display ? 'KE Traveler Display' : 'KE Traveler Sans'} ${size}`,
      fontfile: `public/fonts/${display ? 'manrope' : 'source-sans-3'}-latin.ttf`,
      width,
      rgba: true,
      wrap: 'word-char',
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  if (info.height <= maxHeight && info.width <= width + 2)
    return { input: data, height: info.height };
  if (size > minimum)
    return text(value, width, maxHeight, Math.max(minimum, size - 3), color, face, minimum);
  throw Error(`Preview copy exceeds its print area: ${value}`);
}

function stationery(left: number, width: number, photo: boolean) {
  const start = photo ? 281 : 32;
  return Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="${sky}"/>
    <rect x="${start + 5}" y="40" width="${1158 - start}" height="555" fill="#f7f0da" stroke="#bacadd" transform="rotate(-2 600 315)"/>
    <rect x="${start}" y="40" width="${1168 - start}" height="562" fill="${night}" opacity=".10"/>
    <rect x="${start}" y="34" width="${1168 - start}" height="562" fill="${paper}" stroke="#c8d5da"/>
    <path d="M${left} 512h${width}" stroke="#a8bedc" stroke-width="1.5"/>
    ${
      photo
        ? ''
        : `<path d="M807 478 C845 414 903 526 958 477 S1050 470 1095 499"
      fill="none" stroke="${blue}" stroke-width="2" stroke-dasharray="6 6"/>
      <circle cx="807" cy="478" r="7" fill="${blue}"/>
      <circle cx="1095" cy="499" r="7" fill="${red}"/>
      <circle cx="1095" cy="499" r="12" fill="none" stroke="${red}" stroke-width="2"/>`
    }
  </svg>`);
}

async function postage(compact: boolean): Promise<OverlayOptions> {
  const input = await sharp(previewStamp).resize(compact ? 190 : 396).png().toBuffer();
  return { input, left: compact ? 964 : 760, top: compact ? 8 : 129 };
}

async function photoPrint(page: PagePreview, asset: EditorialMedia) {
  const { credit } = asset;
  const caption = page.photoLabel ?? page.editorial?.cardImageLabel;
  const crop = page.editorial?.cardImageCrop;
  const portrait = asset.height > asset.width;
  const directional =
    !portrait && credit.kind === 'photograph' && (crop === 'east' || crop === 'west');
  const width = portrait ? 388 : 486;
  const kind =
    credit.kind === 'illustration'
      ? 'Illustration'
      : credit.kind === 'video-still'
        ? 'Video still'
        : 'Photo';
  const treatment = directional ? 'Cropped' : 'Resized';
  const labels: PrintText[] = [];
  if (caption) labels.push(await text(caption, width, 42, 18, blue, 'bold', 15));
  labels.push(
    await text(
      `${kind}: ${credit.author} · ${credit.license} · ${treatment}`,
      width,
      58,
      15,
      night,
      'body',
      13,
    ),
  );
  if (credit.sourceLabel)
    labels.push(await text(credit.sourceLabel, width, 38, 13, night, 'body', 12));
  labels.push(
    await text('koreaexperience.com/image-credits#' + asset.id, width, 36, 13, blue, 'body', 12),
  );
  const footer = labels.reduce((sum, label) => sum + label.height + 8, 0);
  const maxHeight = 516 - footer;
  // Only an explicit side crop can cut into the scene. Keep portraits, signs and diagrams intact.
  const photo = await sharp('public' + asset.src)
    .resize(width, directional ? Math.min(maxHeight, 382) : maxHeight, {
      fit: directional ? 'cover' : 'inside',
      position: directional ? crop : undefined,
    })
    .png()
    .toBuffer({ resolveWithObject: true });
  const height = photo.info.height + footer + 34;
  const x = Math.round(286 - width / 2);
  const top = Math.round((630 - height) / 2);
  const layers: OverlayOptions[] = [
    {
      input: Buffer.from(`<svg width="570" height="630" xmlns="http://www.w3.org/2000/svg">
        <rect x="${x - 13}" y="${top - 1}" width="${width + 26}" height="${height + 2}" fill="#f8f1db" stroke="#bccada" transform="rotate(-3.6 286 315)"/>
        <rect x="${x - 12}" y="${top + 6}" width="${width + 32}" height="${height}" fill="${night}" opacity=".12"/>
        <rect x="${x - 16}" y="${top}" width="${width + 32}" height="${height}" fill="#fffef7" stroke="#c8d5da"/>
      </svg>`),
      left: 0,
      top: 0,
    },
    {
      input: photo.data,
      left: Math.round(286 - photo.info.width / 2),
      top: top + 16,
    },
  ];
  let y = top + 16 + photo.info.height;
  for (const label of labels) {
    y += 8;
    layers.push({ input: label.input, left: x, top: y });
    y += label.height;
  }
  const adaptation =
    credit.kind === 'illustration'
      ? 'Illustration contained in a social preview composition. It does not depict a real facility.'
      : `${treatment} ${credit.kind === 'video-still' ? 'video still' : 'photograph'} in a social preview composition. Share-alike licenses also apply to the adapted card.`;
  return { layers, adaptation };
}

interface Copy {
  title: string;
  category: string;
  summary: string;
  fact?: string;
  note: string;
  address: string;
}

async function printCard(
  src: string,
  copy: Copy,
  stamp: OverlayOptions,
  photo?: OverlayOptions[],
) {
  const left = photo ? 579 : 76;
  const width = photo ? 556 : 680;
  const summary = await text(copy.summary, width, 95, copy.fact ? 23 : 27, night, 'body', 18);
  const fact = copy.fact ? await text(copy.fact, width, 73, 20, red, 'bold', 16) : undefined;
  const spacing = 21 + (fact ? 18 + fact.height : 0);
  const available = 348 - spacing - summary.height;
  const title = await text(
    copy.title,
    width,
    Math.min(220, available),
    copy.fact ? 52 : 74,
    blue,
    'display',
    29,
  );
  const top = 148 + Math.floor((available - title.height) / 2);
  const summaryTop = top + title.height + 21;
  const layers: OverlayOptions[] = [
    { input: stationery(left, width, !!photo), left: 0, top: 0 },
    ...(photo ?? []),
    stamp,
    { input: (await text('Korea Experience', 366, 39, 30, blue, 'display')).input, left, top: 62 },
    {
      input: (await text(copy.category.toUpperCase(), 370, 28, 18, red, 'bold', 15)).input,
      left,
      top: 107,
    },
    { input: title.input, left, top },
    { input: summary.input, left, top: summaryTop },
    { input: (await text(copy.note, width, 23, 17, night, 'body', 15)).input, left, top: 532 },
    { input: (await text(copy.address, width, 33, 16, blue, 'bold', 12)).input, left, top: 558 },
  ];
  if (fact) layers.push({ input: fact.input, left, top: summaryTop + summary.height + 18 });
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: sky } })
    .composite(layers)
    .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
    .toFile('public' + src);
}

async function main() {
  const tool = process.argv.find((arg) => arg.startsWith('--tool='))?.slice('--tool='.length);
  if (tool !== undefined && !toolPreviewFor(tool)) throw Error('Unknown tool: ' + tool);
  const targets = new Set(
    process.argv
      .filter((arg) => arg.startsWith('--slug='))
      .map((arg) => arg.slice('--slug='.length)),
  );
  const pages: PagePreview[] = tool
    ? []
    : [...sitePreviews(), ...getLaunchGuides()].filter(
        (page) => !targets.size || targets.has(page.slug),
      );
  const missing = [...targets].filter((slug) => !pages.some((page) => page.slug === slug));
  if (missing.length) throw Error(`Reviewed guide not found: ${missing.join(', ')}`);
  fs.mkdirSync('public/images/cards', { recursive: true });
  const [small, large] = await Promise.all([postage(true), postage(false)]);
  const credits: Record<string, unknown> = targets.size
    ? JSON.parse(fs.readFileSync('data/card-credits.json', 'utf8'))
    : {};
  for (const page of pages) {
    const src = `/images/cards/${page.slug}.jpg`;
    const asset = mediaForSource(page.image);
    if (page.image && !asset) throw Error('Missing registered preview credit: ' + page.slug);
    const photo = asset ? await photoPrint(page, asset) : undefined;
    const path = page.href ?? '/blog/' + page.slug;
    await printCard(
      src,
      {
        title: page.title,
        category: page.category,
        summary: page.excerpt,
        fact: page.editorial?.shareFacts[0],
        note: page.checkedAt
          ? 'Checked ' + page.checkedAt + ' · Confirm current conditions'
          : 'Independent guides · Useful planning tools',
        address: 'koreaexperience.com' + (path === '/' ? '' : path),
      },
      photo ? small : large,
      photo?.layers,
    );
    credits[page.slug] = {
      src,
      fingerprint: cardFingerprint(page, previewStamp),
      sourceImage: page.image,
      credit: asset?.credit,
      adaptation:
        photo?.adaptation ??
        'Typographic social preview with the Korea Experience stamp illustration.',
    };
  }
  if (pages.length)
    fs.writeFileSync('data/card-credits.json', JSON.stringify(credits, null, 2) + '\n');
  if (targets.size) {
    console.log(`Prepared ${targets.size} requested share cards.`);
    return;
  }

  const toolCredits: Record<string, unknown> = tool
    ? JSON.parse(fs.readFileSync('data/tool-card-credits.json', 'utf8'))
    : {};
  for (const preview of TOOL_PREVIEWS) {
    if (tool && preview.slug !== tool) continue;
    const src = toolPreviewImage(preview);
    const activity = culturePaths.includes(preview.href);
    await printCard(
      src,
      {
        title: preview.title,
        category: activity ? 'Play Korea' : 'Travel toolkit',
        summary: preview.facts[0],
        fact: preview.facts[1],
        note: activity ? 'Just for fun · No sign-up required' : 'Planning aids · No live prices or availability',
        address: 'koreaexperience.com' + preview.href,
      },
      large,
    );
    toolCredits[preview.slug] = {
      src,
      fingerprint: toolCardFingerprint(preview, previewStamp),
      kind: 'original editorial diagram',
      note: 'Korea Experience stamp illustration and a code-drawn route. No depicted facility or live result.',
    };
  }
  fs.writeFileSync('data/tool-card-credits.json', JSON.stringify(toolCredits, null, 2) + '\n');
  if (tool) return;
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/generate-routing.ts'], {
    stdio: 'inherit',
  });
  console.log(
    `Prepared ${pages.length} guide/site cards and ${TOOL_PREVIEWS.length} tool cards with the bundled, licensed typefaces.`,
  );
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
