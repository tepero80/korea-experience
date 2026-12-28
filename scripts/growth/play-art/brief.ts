import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import jsQR from 'jsqr';
import sharp from 'sharp';
import { isPlayId, playLink } from '../../../lib/play/campaign';
import type { Challenge } from '../../../lib/play/catalog';

const sources = [
  'youtube',
  'instagram',
  'tiktok',
  'threads',
  'pinterest',
  'bluesky',
  'reddit',
] as const;
type Source = (typeof sources)[number];
const hasVideo = (source: Source) => ['youtube', 'instagram', 'tiktok'].includes(source);

export function mediaRequest(args: string[]) {
  const {
    values: { id, source, dir, audio, ffmpeg },
  } = parseArgs({
    args,
    options: {
      id: { type: 'string' },
      source: { type: 'string' },
      dir: { type: 'string' },
      audio: { type: 'string' },
      ffmpeg: { type: 'string' },
    },
  });
  if (!isPlayId(id)) throw Error('Unknown challenge id');
  const channel = sources.find((s) => s === source);
  if (!channel) throw Error('Unknown source');
  if (!dir || !path.resolve(dir).startsWith(path.resolve('.private/reports') + path.sep)) {
    throw Error('Pass --dir=.private/reports/YYYY-MM-DD/creative');
  }
  const request = { id, source: channel, dir: path.resolve(dir) };
  if (!hasVideo(channel)) return { ...request, video: null };
  if (!audio || !ffmpeg) throw Error('Videos require --audio=<original.wav> and --ffmpeg=<path>');
  if (!/\.wav$/i.test(audio) || !fs.statSync(audio).isFile())
    throw Error('Expected an original WAV');
  const file = fs.openSync(audio, 'r');
  try {
    const header = Buffer.alloc(12);
    fs.readSync(file, header);
    if (header.toString('ascii', 0, 4) !== 'RIFF' || header.toString('ascii', 8) !== 'WAVE') {
      throw Error('Invalid WAV header');
    }
  } finally {
    fs.closeSync(file);
  }
  fs.accessSync(ffmpeg, fs.constants.X_OK);
  if (!fs.statSync(ffmpeg).isFile()) throw Error('Expected an executable --ffmpeg path');
  return { ...request, video: { audio: path.resolve(audio), ffmpeg: path.resolve(ffmpeg) } };
}

export function brief(card: Challenge, source: Source) {
  const { id, title, prompt, choices } = card;
  const video = hasVideo(source);
  const pin = source === 'pinterest';
  const link = playLink(id, source, 'post');
  const address = 'koreaexperience.com/play';
  const hint = card.correct === undefined ? card.results[Number(id.slice(-2)) % 3] : '3 out of 3';
  const options = choices.map((label, i) => 'ABC'[i] + '. ' + label).join('\n');
  const invitation =
    card.correct === undefined ? 'Find your play style.' : 'Can you get all three right?';
  const teaser = video && card.correct === undefined ? `Will you get “${hint}”?` : invitation;
  const caption = source === 'bluesky' ? 'Pick A, B or C.' : options + '\n\n' + invitation;
  return {
    id,
    source,
    author: 'Korea Experience',
    title,
    address,
    hint,
    link,
    qr: playLink(id, source, 'qr'),
    text: [prompt, caption, link].join('\n\n'),
    alt: `${title}. ${prompt}\n${options}\n${teaser} Scan the QR or enter ${id} at ${address}.`,
    media: `${id}-${source}.${video ? 'mp4' : 'png'}`,
    width: pin ? 1000 : 1080,
    height: video ? 1920 : pin ? 1500 : 1350,
    durationSeconds: video ? 15 : null,
  };
}

export async function verifyFrame(frame: Buffer, expected: string) {
  const { data, info } = await sharp(frame)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data !== expected) {
    throw Error('The final QR did not decode to the exact challenge and source');
  }
}
