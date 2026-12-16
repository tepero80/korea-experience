import assert from 'node:assert/strict';
import test from 'node:test';
import { cardFingerprint, previewStamp, toolCardFingerprint } from '../lib/card-fingerprint';
import sharp from 'sharp';
import { TOOLKIT_PREVIEW } from '../lib/tool-preview';

const guide = {
  slug: 'seoul-by-train',
  title: 'Arriving in Seoul',
  category: 'Airports & Transport',
  excerpt: 'Check the station before you board.',
};
const original = Buffer.from('first stamp');
const revised = Buffer.from('revised stamp');

test('the shared postage print includes ink crossing the left edge of the stamp', async () => {
  const { data, info } = await sharp(previewStamp)
    .extractChannel('alpha')
    .raw()
    .toBuffer({ resolveWithObject: true });
  // The cancellation waves and ring must reach the stamp, with no blank column in between.
  for (let x = Math.floor(info.width * 0.08); x < info.width * 0.8; x++) {
    let ink = false;
    for (let y = Math.floor(info.height * 0.34); y < info.height * 0.82; y++) {
      if (data[y * info.width + x] > 80) {
        ink = true;
        break;
      }
    }
    assert(ink, 'A transparent column separates the ink from the stamp at ' + x);
  }
  assert(info.width > info.height);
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
