import fs from 'node:fs';
import sharp from 'sharp';
import type { OverlayOptions } from 'sharp';
import { getLaunchGuides } from '../lib/posts';
import media from '../data/media.json';
import { cardFingerprint, toolCardFingerprint } from '../lib/card-fingerprint';
import { TOOL_PREVIEWS, toolPreviewFor, toolPreviewImage } from '../lib/tool-preview';
import { execFileSync } from 'node:child_process';
import { HOME_DESCRIPTION, HOME_FEATURE, HOME_TITLE } from '../lib/home-feature';

const editorialColors = {
  paper: '#faf6ed',
  ink: '#28241f',
  muted: '#67594c',
  accent: '#963e2c',
  wash: '#f1e7d8',
};

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
async function text(
  text: string,
  size: number,
  width: number,
  color = '#163632',
  bold = false,
  display = false,
) {
  const font = display ? 'KE Traveler Display' : 'KE Traveler Sans';
  return sharp({
    text: {
      text: `<span foreground="${color}" weight="${bold ? 700 : 400}">${escape(text)}</span>`,
      font: `${font} ${size}`,
      fontfile: `public/fonts/${display ? 'manrope' : 'source-sans-3'}-latin.ttf`,
      width,
      rgba: true,
      spacing: 5,
    },
  })
    .png()
    .toBuffer();
}
async function main() {
  fs.mkdirSync('public/images/cards', { recursive: true });
  const tool = process.argv.find(arg => arg.startsWith('--tool='))?.slice('--tool='.length);
  if (tool !== undefined) {
    if (!toolPreviewFor(tool)) throw Error('Unknown tool: ' + tool);
    await generateToolCards(tool);
    return;
  }
  const targets = new Set(process.argv.filter((arg) => arg.startsWith('--slug=')).map((arg) => arg.slice('--slug='.length)));
  const homeTarget = targets.size === 0 || targets.has('korea-experience');
  const guides = getLaunchGuides().filter((post) => targets.size === 0 || targets.has(post.slug));
  const found = new Set(['korea-experience', ...guides.map((post) => post.slug)]);
  const missing = [...targets].filter((slug) => !found.has(slug));
  if (missing.length) throw Error(`Reviewed guide not found: ${missing.join(', ')}`);
  const feature = media.find((asset) => asset.id === HOME_FEATURE.photoId);
  if (homeTarget && feature?.credit.kind !== 'photograph') throw Error('Home feature needs a registered photograph.');
  const credits: Record<string, unknown> = targets.size
    ? JSON.parse(fs.readFileSync('data/card-credits.json', 'utf8'))
    : {};
  for (const post of [
    ...(homeTarget && feature
      ? [
          {
            slug: 'korea-experience',
            title: HOME_TITLE,
            category: 'KOREA TRAVEL GUIDES, MAPS & TRIP PLANNER',
            excerpt: HOME_DESCRIPTION,
            image: feature.src,
            checkedAt: undefined,
          },
        ]
      : []),
    ...guides,
  ]) {
    const details = 'editorial' in post ? post.editorial : undefined;
    const credit = media.find((m) => m.src === post.image)?.credit;
    const crop = details?.cardImageCrop;
    const panelWidth = post.image ? 800 : 1200;
    const copyWidth = post.image ? 710 : 1120;
    const layers: OverlayOptions[] = [];
    if (post.image) {
      const photo = await sharp('public' + post.image)
        .resize(400, crop === 'contain' ? 500 : 630, {
          fit: credit?.kind === 'illustration' || crop === 'contain' ? 'contain' : 'cover',
          position: crop === 'contain' ? undefined : crop,
          background: editorialColors.wash,
        })
        .png()
        .toBuffer();
      layers.push({ input: photo, left: panelWidth, top: 0 });
    }
    let title = await text(post.title, 46, copyWidth, editorialColors.ink, true, true);
    for (const size of [43, 40, 37]) {
      if ((await sharp(title).metadata()).height! <= 220) break;
      title = await text(post.title, size, copyWidth, editorialColors.ink, true, true);
    }
    const titleHeight = (await sharp(title).metadata()).height!;
    const summary = await text(post.excerpt, 21, copyWidth, editorialColors.muted);
    if (titleHeight > 220 || (await sharp(summary).metadata()).height! > 85)
      throw Error(`Card copy needs editing: ${post.slug}`);
    const fact = await text(
      details?.shareFacts[0] ||
        'Practical information for international visitors. Confirm important details for your dates.',
      17,
      copyWidth,
      editorialColors.accent,
      true,
    );
    if ((await sharp(fact).metadata()).height! > 64)
      throw Error(`Card fact is too long: ${post.slug}`);
    layers.push(
      {
        input: Buffer.from(
          `<svg width="${panelWidth}" height="8"><rect width="${panelWidth}" height="8" fill="${editorialColors.accent}"/></svg>`,
        ),
        left: 0,
        top: 0,
      },
      { input: await text('KOREA EXPERIENCE', 21, copyWidth, editorialColors.accent, true, true), left: 40, top: 35 },
      {
        input: await text(post.category.toUpperCase(), 15, copyWidth, editorialColors.muted, true),
        left: 40,
        top: 82,
      },
      { input: title, left: 40, top: 132 },
      { input: summary, left: 40, top: 132 + titleHeight + 24 },
      { input: fact, left: 40, top: 458 },
      {
        input: await text(
          post.checkedAt
            ? 'Checked ' + post.checkedAt + ' · Confirm current conditions'
            : 'Independent guides · Useful planning tools',
          15,
          copyWidth,
          editorialColors.muted,
        ),
        left: 40,
        top: 546,
      },
      {
        input: await text(
          'koreaexperience.com' + (post.slug === 'korea-experience' ? '' : '/blog/' + post.slug),
          13,
          copyWidth,
          editorialColors.ink,
        ),
        left: 40,
        top: 586,
      },
    );
    if (credit) {
      if (details?.cardImageLabel) {
        const imageLabel = await text(details.cardImageLabel, 13, 360, '#ffffff');
        if ((await sharp(imageLabel).metadata()).height! > 26)
          throw Error(`Card image label is too long: ${post.slug}`);
        layers.push({
          input: Buffer.from(`<svg width="400" height="34"><rect width="400" height="34" fill="${editorialColors.ink}" fill-opacity=".93"/></svg>`),
          left: 800,
          top: 500,
        });
        layers.push({
          input: imageLabel,
          left: 820,
          top: 509,
        });
      }
      layers.push({
        input: Buffer.from(
          `<svg width="400" height="96"><rect width="400" height="96" fill="${editorialColors.ink}" fill-opacity=".93"/></svg>`,
        ),
        left: 800,
        top: 534,
      });
      layers.push({
        input: await text(
          `${credit.kind === 'illustration' ? 'Illustration' : credit.kind === 'video-still' ? 'Video still' : 'Photo'}: ${credit.author} · ${credit.license}`,
          13,
          360,
          '#ffffff',
        ),
        left: 820,
        top: 549,
      });
      if ('sourceLabel' in credit && credit.sourceLabel) {
        const attribution = await text(credit.sourceLabel, 10, 360, '#ffffff');
        if ((await sharp(attribution).metadata()).height! > 32)
          throw Error(`Card photo source label is too long: ${post.slug}`);
        layers.push({ input: attribution, left: 820, top: 572 });
      }
      layers.push({
        input: await text('Source & reuse: koreaexperience.com/image-credits', 11, 360, '#ffffff'),
        left: 820,
        top: 604,
      });
    }
    await sharp({ create: { width: 1200, height: 630, channels: 3, background: editorialColors.paper } })
      .composite(layers)
      .jpeg({ quality: 85 })
      .toFile(`public/images/cards/${post.slug}.jpg`);
    credits[post.slug] = {
      src: `/images/cards/${post.slug}.jpg`,
      fingerprint: cardFingerprint(post),
      sourceImage: post.image,
      credit,
      adaptation:
        !post.image
          ? 'Typographic social preview.'
          : credit?.kind === 'illustration'
            ? 'Illustration contained in a social preview composition; it does not depict a real facility.'
            : credit?.kind === 'video-still'
              ? 'Cropped video still in a social preview composition. The source license also applies to the adapted card.'
              : 'Cropped photograph in a social preview composition. Share-alike photo licenses also apply to the adapted card.',
    };
  }
  fs.writeFileSync('data/card-credits.json', JSON.stringify(credits, null, 2) + '\n');
  if (targets.size) {
    console.log(`Prepared ${targets.size} requested share cards.`);
    return;
  }
  await generateToolCards();
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/generate-routing.ts'], {
    stdio: 'inherit',
  });
  console.log(
    `Prepared ${guides.length + 1} guide/site cards and ${TOOL_PREVIEWS.length} tool cards with the bundled, licensed typefaces.`,
  );
}
async function generateToolCards(slug?: string) {
  const toolCredits: Record<string, unknown> = slug
    ? JSON.parse(fs.readFileSync('data/tool-card-credits.json', 'utf8'))
    : {};
  for (const [index, tool] of TOOL_PREVIEWS.entries()) {
    if (slug && tool.slug !== slug) continue;
    const layers: OverlayOptions[] = [
      {
        input: Buffer.from(
          '<svg width="1200" height="630"><rect width="1200" height="630" fill="#f2f7f4"/><rect width="1200" height="8" fill="#086b66"/><path d="M910 130v115h170v150H910v125" fill="none" stroke="#086b66" stroke-width="5" stroke-dasharray="12 9"/><circle cx="910" cy="130" r="20" fill="#e9b15c"/><circle cx="1080" cy="245" r="20" fill="#086b66"/><circle cx="910" cy="395" r="20" fill="#086b66"/><circle cx="910" cy="520" r="20" fill="#e9b15c"/></svg>',
        ),
        left: 0,
        top: 0,
      },
      { input: await text('KOREA EXPERIENCE', 22, 1000, '#086b66', true, true), left: 45, top: 38 },
      {
        input: await text(
          index
            ? 'YOUR TRAVEL DECISION · ' + String(index).padStart(2, '0')
            : 'YOUR PRACTICAL TRAVEL TOOLKIT',
          16,
          740,
          '#546c68',
          true,
        ),
        left: 45,
        top: 90,
      },
      { input: await text(tool.title, 48, 740, '#163632', true, true), left: 45, top: 145 },
      { input: await text(tool.facts[0], 24, 740, '#163632', true), left: 45, top: 340 },
      { input: await text(tool.facts[1], 22, 740, '#546c68'), left: 45, top: 410 },
      {
        input: await text('Planning aids · No live prices or availability', 18, 740, '#315e55'),
        left: 45,
        top: 510,
      },
      {
        input: await text('koreaexperience.com' + tool.href, 17, 740, '#163632'),
        left: 45,
        top: 570,
      },
    ];
    await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#f2f7f4' } })
      .composite(layers)
      .jpeg({ quality: 88 })
      .toFile('public' + toolPreviewImage(tool));
    toolCredits[tool.slug] = {
      src: toolPreviewImage(tool),
      fingerprint: toolCardFingerprint(tool),
      kind: 'original editorial diagram',
      note: 'Original code-drawn route/decision illustration; no depicted facility or live result.',
    };
  }
  fs.writeFileSync('data/tool-card-credits.json', JSON.stringify(toolCredits, null, 2) + '\n');
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
