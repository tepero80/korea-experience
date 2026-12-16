import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const entry = {
  slug: 'first-trip-to-korea-planning-guide',
  contentId: 'first-trip',
  version: 1,
  day: '2099-12-31',
  expires: '2100-01-01',
  approved: true,
  heroMediaId: 'seoul-station-exterior',
  rightsApproved: true,
  title: 'Plan your first Korea trip',
  pinterest: 'Save this checklist before booking your first Korea trip.',
  instagram: 'Plan your airport transfer before booking an arrival-day activity.',
  threads: 'How many full days do you have? Allow time for the airport journey.',
};
const root = process.cwd();

function fixture(t: TestContext) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'ke-social-'));
  t.after(() => fs.rmSync(cwd, { force: true, recursive: true }));
  for (const name of ['data', 'content/posts', '.private/reports', '.private/social']) {
    fs.mkdirSync(path.join(cwd, name), { recursive: true });
  }
  const source = 'content/posts/' + entry.slug + '.md';
  fs.copyFileSync(source, path.join(cwd, source));
  fs.symlinkSync(path.resolve('public'), path.join(cwd, 'public'), 'junction');
  const write = (file: string, data: unknown) =>
    fs.writeFileSync(path.join(cwd, file), JSON.stringify(data));
  const run = (...args: string[]) =>
    spawnSync(
      process.execPath,
      [
        '--import',
        pathToFileURL(require.resolve('tsx')).href,
        path.resolve(root, 'scripts/social/cli.ts'),
        ...args,
      ],
      {
        cwd,
        env: {
          NODE_ENV: 'test',
          PATH: process.env.PATH,
          XDG_CACHE_HOME: cwd,
          TSX_TSCONFIG_PATH: path.join(root, 'tsconfig.json'),
        },
        encoding: 'utf8',
      },
    );
  return { cwd, write, run, card: path.join(cwd, '.private/social/first-trip-v1.jpg') };
}

test('CLI ignores inventory without a manifest and previews only approved campaigns without credentials', async (t) => {
  const { cwd, write, run, card } = fixture(t);
  const empty = run();
  assert.equal(empty.status, 0, empty.stderr);
  assert.deepEqual(JSON.parse(empty.stdout).posts, []);
  write('data/social-queue.json', [entry]);
  const result = run('preview');
  assert.equal(result.status, 0, result.stderr);
  const { posts } = JSON.parse(result.stdout);
  assert.deepEqual(
    posts.map((p: { dueAt: string }) => p.dueAt),
    ['2099-12-31T04:00:00.000Z', '2099-12-31T11:00:00.000Z', '2099-12-31T23:00:00.000Z'],
  );
  for (const [index, channel] of (['pinterest', 'instagram', 'threads'] as const).entries()) {
    const post = posts[index];
    assert.equal(post.channel, channel);
    assert.equal(post.card, '.private/social/first-trip-v1.jpg', channel);
    assert.equal(post.title, entry.title, channel);
    assert.equal(
      post.url,
      'https://koreaexperience.com/blog/first-trip-to-korea-planning-guide?utm_source=' +
        channel +
        '&utm_medium=social&utm_campaign=ke90&utm_content=first-trip',
    );
    assert.ok(post.text.includes(entry[channel]));
    if (channel !== 'pinterest') assert.ok(post.text.includes(post.url));
    if (channel !== 'threads') assert.match(post.text, /Narubaru7.*CC BY 4.0/);
  }
  const photo = await sharp(card).metadata();
  assert.deepEqual([photo.width, photo.height, photo.format], [1080, 1350, 'jpeg']);
  assert.equal(fs.existsSync(path.join(cwd, '.private/social/state.json')), false);
});

test('no card is rendered when rights, hero identity or approval is missing', (t) => {
  const { write, run, card } = fixture(t);
  for (const patch of [
    { rightsApproved: false },
    { heroMediaId: 'bukchon' },
    { approved: false },
  ]) {
    write('data/social-queue.json', [{ ...entry, ...patch }]);
    const result = run('preview');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /approval|rights|hero/i);
    assert.equal(fs.existsSync(card), false);
  }
});

test('an empty queue selects nothing and an omitted title uses the guide title', (t) => {
  const { write, run } = fixture(t);
  write('data/social-queue.json', []);
  assert.deepEqual(JSON.parse(run().stdout).posts, []);
  write('data/social-queue.json', [{ ...entry, title: undefined }]);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    JSON.parse(result.stdout).posts[0].title,
    'Your First Korea Trip: A Practical Plan Before You Book',
  );
});

test('a long headline leaves room for the reviewed tip and the photo credit', async (t) => {
  const { write, run, card } = fixture(t);
  const title =
    'Your First Korea Trip: A Practical Plan Before You Book Airport Transfers, Money and Transport';
  const tip = 'Allow time to get from 서울역 to your hotel before booking an arrival-day activity.';
  write('data/social-queue.json', [{ ...entry, title, tip }]);
  const result = run('preview');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).posts[0].title, title);
  const image = await sharp(card).metadata();
  assert.deepEqual([image.width, image.height], [1080, 1350]);
  const original = fs.readFileSync(card);
  write('data/social-queue.json', [{ ...entry, title, tip: 'Check your route from 서울역.' }]);
  const changed = run('preview');
  assert.equal(changed.status, 0, changed.stderr);
  assert.ok(!original.equals(fs.readFileSync(card)), 'The reviewed tip disappeared from the card');
  const gap = await sharp(original)
    .extract({ left: 60, top: 1166, width: 960, height: 14 })
    .greyscale()
    .raw()
    .toBuffer();
  assert.ok(
    gap.every((pixel) => pixel > 218),
    'The headline overlaps the credit margin',
  );
});

test('two reviewed guides cannot share a Korean posting day even before card rendering', (t) => {
  const { cwd, write, run, card } = fixture(t);
  const slug = 'korea-winter-packing-checklist';
  const source = 'content/posts/' + slug + '.md';
  fs.copyFileSync(source, path.join(cwd, source));
  write('data/social-queue.json', [
    entry,
    { ...entry, slug, contentId: 'packing', heroMediaId: 'seoul-forest-snow-walk' },
  ]);
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /one campaign per.*day/i);
  assert.equal(fs.existsSync(card), false);
});

test('a reviewed in-article photo can replace the hero, with its own attribution only', (t) => {
  const { write, run, card } = fixture(t);
  write('data/social-queue.json', [{ ...entry, photoMediaId: 'bukchon' }]);
  const unrelated = run();
  assert.equal(unrelated.status, 1);
  assert.equal(fs.existsSync(card), false);
  write('data/social-queue.json', [{ ...entry, photoMediaId: 'hongdae-station-exit' }]);
  const contextual = run();
  assert.equal(contextual.status, 0, contextual.stderr);
  assert.match(contextual.stdout, /RyuMinjoo.*CC BY-SA 4.0/);
  assert.doesNotMatch(contextual.stdout, /Narubaru7/);
});

test('an expired entry no longer participates in approval checks for the active queue', (t) => {
  const { write, run, card } = fixture(t);
  write('data/social-queue.json', [
    { ...entry, day: '2009-05-01', expires: '2009-05-12', approved: false },
    entry,
  ]);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  const posts = JSON.parse(result.stdout).posts;
  assert.equal(posts.length, 3);
  assert.equal(fs.existsSync(card), true);
  assert.match(posts[0].text, /2024/);
  assert.match(posts[1].text, /2024/);
  assert.ok(!posts[2].text.includes('Photo by'));
});
