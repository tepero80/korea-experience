import assert from 'node:assert/strict';
import test from 'node:test';
import QRCode from 'qrcode';
import { challenges } from '../lib/play/catalog';
import { playLink } from '../lib/play/campaign';
import { brief, mediaRequest, verifyFrame } from '../scripts/growth/play-art/brief';

const shot = challenges.find((card) => card.id === 'stage-01')!;
const dir = '.private/reports/2026-12-28/creative';

test('social artwork uses the real question and different channel links for the post and QR', () => {
  for (const source of [
    'youtube',
    'instagram',
    'tiktok',
    'threads',
    'pinterest',
    'bluesky',
    'reddit',
  ] as const) {
    const data = brief(shot, source);
    const video = ['instagram', 'youtube', 'tiktok'].includes(source);
    assert.equal(data.durationSeconds, video ? 15 : null);
    assert.equal(data.media, `stage-01-${source}.${video ? 'mp4' : 'png'}`);
    assert.equal(data.width, source === 'pinterest' ? 1000 : 1080);
    assert.equal(data.height, video ? 1920 : source === 'pinterest' ? 1500 : 1350);
    assert.equal(data.link, playLink(shot.id, source, 'post'));
    assert.equal(data.qr, playLink(shot.id, source, 'qr'));
    assert.ok(data.text.includes(shot.prompt) && data.text.includes(data.link));
    for (const choice of shot.choices) assert.ok(data.alt.includes(choice));
    assert.ok(shot.results.includes(data.hint));
    assert.ok(data.alt.includes('koreaexperience.com/play') && data.alt.includes(shot.id));
    assert.ok(!/bio|profile|sponsored/i.test(data.text));
  }
});

test('graded challenges never print the solution or a particular answer as the teaser', () => {
  for (const card of challenges) {
    const video = brief(card, 'tiktok');
    const post = brief(card, 'bluesky');
    assert.ok(post.text.length <= 300, card.id);
    if (card.correct !== undefined) {
      const changed = {
        ...card,
        correct: (card.correct + 1) % 3,
        results: ['other A', 'other B', 'other C'] as typeof card.results,
        note: 'Different solution',
      };
      assert.deepEqual(brief(changed, 'tiktok'), video, card.id);
      assert.deepEqual(brief(changed, 'bluesky'), post, card.id);
    } else {
      assert.ok(card.results.includes(video.hint) && video.alt.includes(video.hint), card.id);
    }
  }
});

test('render requests are confined to private reports with a valid id, channel and video inputs', () => {
  const good = ['--id=stage-01', '--source=threads', '--dir=' + dir];
  assert.equal(mediaRequest(good).source, 'threads');
  assert.throws(() => mediaRequest(['--id=stage-31', ...good.slice(1)]), /challenge/i);
  assert.throws(() => mediaRequest([good[0], '--source=friend', good[2]]), /source/i);
  assert.throws(() => mediaRequest([...good.slice(0, 2), '--dir=public']), /private/);
  assert.throws(
    () => mediaRequest([...good.slice(0, 2), '--dir=' + dir + '/../../../../public']),
    /private/,
  );
  assert.throws(() => mediaRequest([good[0], '--source=youtube', good[2]]), /audio/);
  assert.throws(
    () =>
      mediaRequest([
        good[0],
        '--source=tiktok',
        good[2],
        '--audio=public/brand/postage.webp',
        '--ffmpeg=' + process.execPath,
      ]),
    /wav/i,
  );
});

test('QR verification rejects a frame from the wrong channel', async () => {
  const value = playLink('food-03', 'instagram', 'qr');
  const frame = await QRCode.toBuffer(value, { width: 480, margin: 4 });
  await verifyFrame(frame, value);
  await assert.rejects(verifyFrame(frame, playLink('food-03', 'tiktok', 'qr')), /QR/);
});
