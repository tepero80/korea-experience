import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { SITE_CONFIG } from '../../lib/constants';
import {
  campaigns,
  cardDescription,
  creditLine,
  directory,
  SocialError,
  type Campaign,
} from './campaign';

export async function previewCampaigns() {
  const queue = campaigns();
  for (const campaign of queue) await renderCard(campaign);
  return queue;
}

const ink = '#133f9f';
const navy = '#143258';
const faces = {
  script: ['Yellowtail,SignPainter,Brush Script MT,cursive', 'yellowtail.woff2'],
  headline: ['Instrument Serif,Didot,Georgia,serif', 'instrument-serif.woff2'],
  body: ['KE Traveler Sans,Helvetica Neue,Arial,sans-serif', 'source-sans-3-latin.ttf'],
};
const paper = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350">
  <defs><filter id="shadow"><feGaussianBlur stdDeviation="12"/></filter></defs>
  <rect width="1080" height="1350" fill="#d8ebf8"/>
  <g transform="rotate(-2 540 675)">
    <rect x="43" y="68" width="990" height="1242" filter="url(#shadow)" fill="#143258" opacity=".18"/>
    <rect x="43" y="57" width="990" height="1242" fill="#f6f0dc"/>
  </g>
  <rect x="40" y="55" width="1000" height="1256" filter="url(#shadow)" fill="#143258" opacity=".19"/>
  <rect x="40" y="44" width="1000" height="1256" fill="#fffcef"/>
  <path d="M80 1148h428m64 0h428" stroke="#133f9f" stroke-opacity=".5" stroke-width="2"/>
  <path d="M540 1132l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#b6300b"/>
</svg>`);

async function label(
  value: string,
  face: keyof typeof faces,
  color: string,
  width: number,
  height: number,
  size: number,
  minimum: number,
) {
  const [family, file] = faces[face];
  // Pango caches the first file path even after a temporary working directory is removed.
  const fontfile = fs.realpathSync(path.join('public/fonts', file));
  const escaped = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  for (let points = size; points >= minimum; points -= 2) {
    const { data, info } = await sharp({
      text: {
        text: `<span foreground="${color}">${escaped}</span>`,
        font: family + ' ' + points,
        fontfile,
        width,
        align: 'center',
        wrap: 'word-char',
        rgba: true,
      },
    })
      .png()
      .toBuffer({ resolveWithObject: true });
    if (info.height <= height && info.width <= width) return { input: data, ...info };
  }
  throw new SocialError('Shorten the card title or check the credit layout.');
}

async function photograph({ photo, guide }: Campaign, width: number, height: number) {
  const hero = photo.src === guide.image;
  const crop = hero ? guide.editorial?.cardImageCrop : undefined;
  const image = sharp('public' + photo.src);
  // Keep portrait originals, contextual signs and explicitly protected frames intact.
  if (hero && crop !== 'contain' && photo.height <= photo.width) {
    const [x, y] = (photo.focal ?? '50% 50%').split(' ').map(parseFloat);
    const scale = Math.max(width / photo.width, height / photo.height);
    const w = Math.round(width / scale);
    const h = Math.round(height / scale);
    image.extract({
      left: Math.round((photo.width - w) * (crop === 'west' ? 0 : crop === 'east' ? 1 : x / 100)),
      top: Math.round((photo.height - h) * (y / 100)),
      width: w,
      height: h,
    });
  }
  const { data, info } = await image
    .resize(width, height, { fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { input: data, ...info };
}

export async function renderCard(campaign: Campaign) {
  const { photo, card, title } = campaign;
  const portrait = photo.height > photo.width;
  const heading = title.replace(/\b(in|at|to|for|near) (\S+)$/i, '$1\u00a0$2');
  const description = cardDescription(campaign);
  const copyWidth = portrait ? 368 : 914;
  const [brand, stamp, headline, caption, credit, source] = await Promise.all([
    label(SITE_CONFIG.name, 'script', ink, 528, 108, 90, 46),
    sharp('public/brand/postage.webp').resize(338).png().toBuffer(),
    label(heading, 'headline', ink, copyWidth, portrait ? 448 : 190, 90, 32),
    label(description, 'body', navy, copyWidth, portrait ? 310 : 116, 38, 22),
    label(creditLine(photo) + ' · Adapted for this card', 'body', navy, 932, 60, 26, 18),
    label(SITE_CONFIG.domain + '/image-credits#' + photo.id, 'body', ink, 932, 26, 24, 18),
  ]);

  const copyHeight = headline.height + 23 + caption.height;
  const copyTop = portrait ? Math.round(670 - copyHeight / 2) : 1105 - copyHeight;
  const copyCenter = portrait ? 820 : 540;
  const photoHeight = portrait ? 880 : copyTop - 258;
  const image = await photograph(campaign, portrait ? 530 : 940, photoHeight);
  const creditTop = Math.round(1226 - (credit.height + 10 + source.height) / 2);
  const bytes = await sharp(paper)
    .composite([
      {
        input: image.input,
        left: Math.round((portrait ? 335 : 540) - image.width / 2),
        top: 226 + Math.round((photoHeight - image.height) / 2),
      },
      { input: brand.input, left: 83, top: 131 - Math.round(brand.height / 2) },
      { input: stamp, left: 713, top: 6 },
      { input: headline.input, left: copyCenter - Math.round(headline.width / 2), top: copyTop },
      {
        input: caption.input,
        left: copyCenter - Math.round(caption.width / 2),
        top: copyTop + headline.height + 23,
      },
      { input: credit.input, left: 540 - Math.round(credit.width / 2), top: creditTop },
      {
        input: source.input,
        left: 540 - Math.round(source.width / 2),
        top: creditTop + credit.height + 10,
      },
    ])
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
    .toBuffer();
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  fs.writeFileSync(card, bytes, { mode: 0o600 });
  return bytes;
}
