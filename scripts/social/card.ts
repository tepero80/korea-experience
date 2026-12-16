import fs from 'node:fs';
import sharp from 'sharp';
import { campaigns, creditLine, directory, SocialError, type Campaign } from './campaign';

export async function previewCampaigns() {
  const queue = campaigns();
  for (const campaign of queue) await renderCard(campaign);
  return queue;
}

async function label(
  value: string,
  size: number,
  color: string,
  maxHeight: number,
  bold = false,
  minimum = size,
): Promise<{ data: Buffer; height: number }> {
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
  if (info.height <= maxHeight) return { data, height: info.height };
  if (size > minimum)
    return label(value, Math.max(minimum, size - 6), color, maxHeight, bold, minimum);
  throw new SocialError('Shorten the card title or check the credit layout.');
}

export async function renderCard({ guide, photo, card, title, tip }: Campaign) {
  const crop = photo.src === guide.image ? guide.editorial?.cardImageCrop : undefined;
  const image = await sharp('public' + photo.src)
    .resize(1080, 750, {
      fit: crop === 'contain' || photo.height > photo.width ? 'contain' : 'cover',
      position: crop === 'contain' ? undefined : crop,
      background: '#eeeae1',
    })
    .png()
    .toBuffer();
  const heading = title.replace(/\b(in|at|to|for|near) (\S+)$/i, '$1\u00a0$2');
  const description =
    tip || (photo.src === guide.image && guide.editorial?.cardImageLabel) || photo.alt;
  const headingImage = await label(heading, 76, '#28241f', 270, true, 46);
  const caption =
    headingImage.height <= 180 && description.length <= 95
      ? [{ input: (await label(description, 33, '#67594c', 88)).data, left: 60, top: 1074 }]
      : [];
  const bytes = await sharp({
    create: { width: 1080, height: 1350, channels: 3, background: '#faf6ed' },
  })
    .composite([
      { input: image, left: 0, top: 0 },
      {
        input: (await label('KOREA EXPERIENCE', 32, '#963e2c', 50, true)).data,
        left: 60,
        top: 802,
      },
      { input: headingImage.data, left: 60, top: 868 },
      ...caption,
      { input: (await label(creditLine(photo), 25, '#67594c', 70)).data, left: 60, top: 1187 },
      {
        input: (await label('koreaexperience.com/image-credits#' + photo.id, 22, '#67594c', 60))
          .data,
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
