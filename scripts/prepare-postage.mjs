import sharp from 'sharp';

// Compose once so the circular cancellation always crosses the stamp, including on small cards.
const background = '#00000000';
const stamp = await sharp('public/brand/stamp.webp')
  .resize(406)
  .rotate(9, { background })
  .png()
  .toBuffer();
const ink = await sharp('assets/brand/postmark.svg', { density: 360 })
  .resize(624)
  .rotate(-10, { background })
  .ensureAlpha()
  .linear([1, 1, 1, 0.85], [0, 0, 0, 0])
  .png()
  .toBuffer();

const master = await sharp({ create: { width: 900, height: 620, channels: 4, background } })
  .composite([
    { input: stamp, left: 409, top: 8 },
    { input: ink, left: 0, top: 202 },
  ])
  .png()
  .toBuffer();

for (const [width, name] of [[900, 'postage'], [270, 'postage-small']]) {
  await sharp(master)
    .resize(width)
    .webp({ quality: 95, alphaQuality: 100 })
    .toFile('public/brand/' + name + '.webp');
}
