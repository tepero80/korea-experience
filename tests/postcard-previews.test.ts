import assert from 'node:assert/strict';
import test from 'node:test';
import { cardFingerprint, previewStamp, toolCardFingerprint } from '../lib/card-fingerprint';
import sharp, { type OverlayOptions } from 'sharp';
import { TOOLKIT_PREVIEW } from '../lib/tool-preview';

const guide = {
  slug: 'seoul-by-train',
  title: 'Arriving in Seoul',
  category: 'Airports & Transport',
  excerpt: 'Check the station before you board.',
};
const original = Buffer.from('first stamp');
const revised = Buffer.from('revised stamp');

async function assertPostmark(image: Buffer | string, control: Buffer) {
  const { data, info } = await sharp(image)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.equal(data.length, control.length);
  // On the upper arc, blue ink adds color to clear paper and darkens the stamp's red channel.
  let inside = 0;
  let outside = 0;
  for (let y = Math.floor(info.height * 0.32); y < info.height * 0.45; y++) {
    for (let x = Math.floor(info.width * 0.44); x < info.width * 0.6; x++) {
      const pixel = (y * info.width + x) * 4;
      if (data[pixel + 3] <= 80) continue;
      if (control[pixel + 3] === 0 && data[pixel + 2] - data[pixel] > 30) outside++;
      if (control[pixel + 3] >= 220 && control[pixel] - data[pixel] > 60) inside++;
    }
  }
  // Count a patch on each side, well above stray WebP and resampling noise.
  const minimum = Math.ceil(info.width * info.height * 0.0005);
  assert(inside >= minimum, `Expected postmark ink on the stamp, saw ${inside} pixels`);
  assert(outside >= minimum, `Expected postmark ink outside the stamp, saw ${outside} pixels`);

  // The cancellation waves and ring must reach the stamp, with no blank column in between.
  for (let x = Math.floor(info.width * 0.08); x < info.width * 0.8; x++) {
    let ink = false;
    for (let y = Math.floor(info.height * 0.34); y < info.height * 0.82; y++) {
      if (data[(y * info.width + x) * 4 + 3] > 80) {
        ink = true;
        break;
      }
    }
    assert(ink, 'A transparent column separates the ink from the stamp at ' + x);
  }
  assert(info.width > info.height);
}

test('the shared postage print includes ink crossing the left edge of the stamp', async (t) => {
  const background = '#00000000';
  const stamp = {
    input: await sharp('public/brand/stamp.webp')
      .resize(406)
      .rotate(9, { background })
      .png()
      .toBuffer(),
    left: 409,
    top: 8,
  };
  async function ink(width: number) {
    const input = await sharp('assets/brand/postmark.svg', { density: 360 })
      .resize(width)
      .rotate(-10, { background })
      .ensureAlpha()
      .linear([1, 1, 1, 0.85], [0, 0, 0, 0])
      .png()
      .toBuffer();
    return { input, left: 0, top: 202 };
  }
  function master(...layers: OverlayOptions[]) {
    return sharp({ create: { width: 900, height: 620, channels: 4, background } })
      .composite(layers)
      .png()
      .toBuffer();
  }
  const stampOnly = await master(stamp);
  const reversed = await master(await ink(624), stamp);
  const detached = await master(stamp, await ink(450));
  for (const [width, image] of [
    [900, previewStamp],
    [270, 'public/brand/postage-small.webp'],
  ] as const) {
    const { data: control, info } = await sharp(stampOnly)
      .resize(width)
      .raw()
      .toBuffer({ resolveWithObject: true });
    await t.test(`${width}px committed print`, () => assertPostmark(image, control));
    await t.test(`${width}px rejects an upper arc clipped to the stamp`, async () => {
      // Leave the bottom half intact so the waves still reach the stamp.
      const mask = Buffer.from(control).fill(255, control.length / 2);
      const clipped = await sharp(image)
        .composite([{ input: mask, raw: info, blend: 'dest-in' }])
        .png()
        .toBuffer();
      await assert.rejects(assertPostmark(clipped, control), /ink outside the stamp/);
    });
    for (const [defect, fixture] of [
      ['reversed layers', reversed],
      ['detached ink', detached],
    ] as const) {
      await t.test(`${width}px rejects ${defect}`, async () => {
        const print = await sharp(fixture)
          .resize(width)
          .webp({ quality: 95, alphaQuality: 100 })
          .toBuffer();
        await assert.rejects(assertPostmark(print, control), /ink on the stamp/);
      });
    }
  }
});

test('a new stamp invalidates even a guide preview without a cover', () => {
  assert.notEqual(cardFingerprint(guide, original), cardFingerprint(guide, revised));
});

test('a new stamp invalidates planning tool previews', () => {
  assert.notEqual(
    toolCardFingerprint(TOOLKIT_PREVIEW, original),
    toolCardFingerprint(TOOLKIT_PREVIEW, revised),
  );
});

test('a changed printed guide address invalidates a preview with unchanged text', () => {
  assert.notEqual(
    cardFingerprint(guide, original),
    cardFingerprint({ ...guide, slug: 'arriving-in-seoul' }, original),
  );
});
