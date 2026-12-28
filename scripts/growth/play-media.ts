import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { challenges } from '../../lib/play/catalog';
import { brief, mediaRequest, verifyFrame } from './play-art/brief';
import { painter } from './play-art/postcard';

type Video = NonNullable<ReturnType<typeof mediaRequest>['video']>;
const fps = 30;

async function film(
  video: Video,
  frame: (seconds: number) => Promise<Buffer>,
  duration: number,
  file: string,
) {
  async function* sequence() {
    for (let n = 0; n < fps * duration; ++n) yield await frame(n / fps);
  }
  const encoder = spawn(
    video.ffmpeg,
    [
      '-nostdin',
      '-loglevel',
      'error',
      '-n',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-c:v',
      'mjpeg',
      '-i',
      'pipe:0',
      '-stream_loop',
      '-1',
      '-f',
      'wav',
      '-i',
      video.audio,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-map_metadata',
      '-1',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '16',
      '-threads',
      '4',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000',
      '-af',
      `afade=t=out:st=${duration - 0.35}:d=0.35`,
      '-t',
      String(duration),
      '-movflags',
      '+faststart',
      file,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  );
  try {
    const [[code]] = await Promise.all([
      once(encoder, 'close'),
      pipeline(sequence(), encoder.stdin),
    ]);
    if (code !== 0) throw Error('Video encoding failed');
  } catch (error) {
    encoder.kill();
    throw error;
  }
  // Check the actual muxed streams, independent of the canvas and WAV inputs.
  const audio = execFileSync(video.ffmpeg, [
    '-loglevel',
    'error',
    '-i',
    file,
    '-map',
    '0:a:0',
    '-ac',
    '1',
    '-ar',
    '8000',
    '-f',
    'u8',
    'pipe:1',
  ]);
  if (
    audio.length < (duration - 0.1) * 8000 ||
    !audio.some((sample) => Math.abs(sample - 128) > 1)
  ) {
    throw Error('Missing or silent soundtrack');
  }
  return execFileSync(
    video.ffmpeg,
    [
      '-loglevel',
      'error',
      '-ss',
      String(duration - 0.2),
      '-i',
      file,
      '-frames:v',
      '1',
      '-c:v',
      'png',
      '-f',
      'image2pipe',
      'pipe:1',
    ],
    { maxBuffer: 10 * 1024 * 1024 },
  );
}

async function render(args: string[]) {
  const { id, source, dir, video } = mediaRequest(args);
  const card = challenges.find((item) => item.id === id);
  if (!card) throw Error('Unknown challenge');
  const data = brief(card, source);
  let parent = '.';
  for (const part of path.relative('.', dir).split(path.sep)) {
    parent = path.join(parent, part);
    fs.mkdirSync(parent, { recursive: true, mode: 0o700 });
    if (!fs.lstatSync(parent).isDirectory())
      throw Error('Expected a private directory without symlinks');
  }
  const media = path.join(dir, data.media);
  const post = path.join(dir, id + '-' + source + '.json');
  if (fs.existsSync(post) || fs.existsSync(media))
    throw Error('Creative already exists. Choose a new private directory.');

  const temp = fs.mkdtempSync(path.join(dir, '.render-'));
  const file = path.join(temp, data.media);
  try {
    const browser = await chromium.launch({ args: ['--disable-gpu'] });
    try {
      const page = await browser.newPage({ offline: true, serviceWorkers: 'block' });
      await page.route('**/*', (request) => request.abort());
      const draw = await painter(page, card, data);
      const frame = async (t: number) =>
        Buffer.from(await draw.evaluate((fn, t) => fn(t), t), 'base64');
      if (video && data.durationSeconds) {
        await verifyFrame(await film(video, frame, data.durationSeconds, file), data.qr);
      } else {
        const png = await frame(0);
        await verifyFrame(png, data.qr);
        fs.writeFileSync(file, png, { flag: 'wx' });
      }
    } finally {
      await browser.close();
    }
    fs.chmodSync(file, 0o600);
    // Hard links create both final names exclusively, even for simultaneous runs.
    const json = path.join(temp, 'post.json');
    fs.writeFileSync(json, JSON.stringify(data, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    fs.linkSync(file, media);
    try {
      fs.linkSync(json, post);
    } catch (error) {
      fs.unlinkSync(media);
      throw error;
    }
    console.log(JSON.stringify({ media, post, qrVerified: true }));
  } finally {
    fs.rmSync(temp, { force: true, recursive: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  render(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
