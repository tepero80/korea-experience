import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { productionProof } from '../scripts/growth/deployment';
import { campaigns } from '../scripts/social/campaign';
import { runSocial } from '../scripts/social/delivery';
import { renderCard } from '../scripts/social/card';
import sharp from 'sharp';
import { discoverAccounts } from '../scripts/social/buffer';
import { publicPost, verifyGuide } from '../scripts/social/verification';

const day = '2099-12-31';
const slug = 'first-trip-to-korea-planning-guide';
const origin = 'https://koreaexperience.com';
const photo = '/images/editorial/seoul-station-exterior-1280.webp';
const route = '/blog/' + slug;
const commit = 'c'.repeat(40);
const host = 'abcdef12.korea-experience.pages.dev';
const links = [
  'https://www.pinterest.com/pin/123/',
  'https://www.instagram.com/p/Abc123/',
  'https://www.threads.com/@example/post/123',
];
test('Buffer can omit the trailing slash on a pin without granting redirect permission', async (t) => {
  const address = links[0];
  const requests: string[] = [];
  let destination = address;
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    requests.push(url);
    assert.equal(options.redirect, 'error');
    if (url !== address) return new Response(null, { status: 301, headers: { location: address } });
    return new Response('<link rel="canonical" href="' + destination + '">', {
      headers: { 'content-type': 'text/html' },
    });
  });
  assert.equal(await publicPost('pinterest', address.slice(0, -1)), true);
  assert.deepEqual(requests, [address]);
  destination = 'https://www.pinterest.com/pin/999/';
  assert.equal(await publicPost('pinterest', address), false);
  destination = 'https://www.pinterest.com/login/';
  assert.equal(await publicPost('pinterest', address), false);
  assert.equal(await publicPost('pinterest', 'https://untrusted.example/pin/123'), false);
  assert.equal(requests.length, 3);
});
const env = { KE_SOCIAL_PUBLISH: '1', BUFFER_ACCESS_TOKEN: 'fixture-secret' };
const entry = {
  slug,
  contentId: 'first-trip',
  version: 1,
  day,
  expires: '2100-01-01',
  approved: true,
  heroMediaId: 'seoul-station-exterior',
  rightsApproved: true,
  title: 'Your first Korea trip',
  tip: 'Take Exit 7 to reach the venue.',
  pinterest: 'Save this checklist before booking.',
  instagram: 'Allow time to get from your airport to your hotel.',
  threads: 'Count the full days you have before booking timed visits.',
};
const networks = ['pinterest', 'instagram', 'threads'];

test('account discovery reads the candidate board without enabling other channels', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url: string, request: RequestInit) => {
    assert.equal(url, 'https://api.buffer.com');
    const { query, variables } = JSON.parse(String(request.body));
    assert.doesNotMatch(query, /mutation/);
    if (query.includes('query Organizations')) {
      return Response.json({ data: { account: { organizations: [{ id: 'one', name: 'Test' }] } } });
    }
    assert.equal(variables.organizationId, 'one');
    return Response.json({
      data: {
        channels: [
          {
            service: 'pinterest',
            id: 'pin',
            metadata: { boards: [{ name: 'Travel', serviceId: 'board' }] },
          },
          { service: 'facebook', id: 'other' },
        ],
      },
    });
  });
  const [org] = await discoverAccounts('mock');
  assert.deepEqual(
    org.candidates.map((item) => item.id),
    ['pin'],
  );
  assert.equal(org.candidates[0].metadata?.boards?.[0].serviceId, 'board');
});
const config = {
  organizationId: 'org',
  pinterest: { id: 'pin', serviceId: 'owner-pin', boardServiceId: 'board' },
  instagram: { id: 'ig', serviceId: 'owner-ig' },
  threads: { id: 'th', serviceId: 'owner-th' },
};
type Attachment = {
  id: string;
  type: string;
  status: string;
  mimeType: string;
  source: string;
  image: { altText: string };
};
const storedPhoto = 'https://buffer-media-uploads.s3.amazonaws.com/example/card.jpg';
interface Remote {
  id: string;
  channelId: string;
  dueAt: string;
  sentAt?: string | null;
  text: string;
  status: string;
  schedulingType: string;
  externalLink?: string;
  metadata?: { url: string };
  assets?: Attachment[];
}
interface CreateInput extends Omit<Remote, 'assets'> {
  mode: string;
  assets: { image: { id: string; metadata: { altText: string } } }[];
  metadata: {
    url: string;
    pinterest?: { boardServiceId: string; url: string };
    instagram?: { type: string; shouldShareToFeed: boolean };
  };
}

function setup(t: TestContext) {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2099-12-19T00:00:00Z') });
  const root = process.cwd();
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'ke-buffer-'));
  t.after(() => {
    process.chdir(root);
    fs.rmSync(cwd, { force: true, recursive: true });
  });
  fs.symlinkSync(path.join(root, 'public'), path.join(cwd, 'public'), 'junction');
  fs.symlinkSync(path.join(root, 'content'), path.join(cwd, 'content'), 'junction');
  process.chdir(cwd);
  for (const dir of ['data', '.private/social', '.private/reports'])
    fs.mkdirSync(dir, { recursive: true });
  const write = (file: string, value: unknown) => fs.writeFileSync(file, JSON.stringify(value));
  const report = {
    commit,
    branch: 'main',
    domain: origin,
    deployment: {
      provider: 'Cloudflare Pages',
      environment: 'production',
      status: 'success',
      host,
    },
    checks: [{ route, status: 200, canonical: true, ok: true }],
  };
  write('.private/reports/release-latest.json', report);
  write('.private/social/accounts.json', config);
  write('data/social-queue.json', [entry]);
  const channels = [config.pinterest, config.instagram, config.threads].map((account, i) => ({
    ...account,
    service: networks[i],
    organizationId: 'org',
    type: 'business',
    isDisconnected: false,
    isLocked: false,
    isQueuePaused: false,
    allowedActions: ['scheduleUpdates'],
    metadata: { defaultToReminders: false, boards: [{ serviceId: 'board' }] },
  }));
  const fixture = {
    channels,
    report,
    write,
    creates: [] as CreateInput[],
    remote: [] as Remote[],
    uploads: [] as RequestInit[],
    calls: [] as string[],
    html:
      '<html lang="en"><head><link rel="canonical" href="' +
      origin +
      route +
      '"></head><body><h1>Your First Korea Trip: A Practical Plan Before You Book</h1>' +
      '<header class="article-header" data-campaign-id="first-trip"></header><figure class="article-cover"><img src="' +
      photo +
      '"></figure>' +
      '<article class="article-body">Reviewed content</article></body></html>',
    dirty: '',
    proof: productionProof(commit, host),
    badImage: false,
    reject: false,
    loseResponse: false,
    publicPost: false,
    authLeak: false,
    pageSize: 20,
    failRead: false,
    rateLimit: false,
    organizationChannels: 3,
    durableIntent: true,
    omitImage: false,
    wrongBytes: false,
    noImageAccess: false,
  };
  t.mock.method(childProcess, 'execFileSync', (_tool: string, args: string[]) => {
    if (args.includes('rev-parse')) return commit;
    if (!fixture.dirty || (args.includes('--') && !args.includes(fixture.dirty))) return '';
    return ' M ' + fixture.dirty;
  });
  t.mock.method(globalThis, 'fetch', async (input: URL | string, init: RequestInit = {}) => {
    const url = new URL(input);
    const auth = new Headers(init.headers).get('authorization');
    const api = ['api.buffer.com', 'uploads.buffer.com'].includes(url.host);
    if (auth !== (api ? 'Bearer fixture-secret' : null)) fixture.authLeak = true;
    fixture.calls.push(url.href);
    if (url.origin === origin) {
      if (url.pathname === '/release-proof.txt') return new Response(fixture.proof);
      if (url.pathname === route)
        return new Response(fixture.html, { headers: { 'Content-Type': 'text/html' } });
      if (url.pathname === photo)
        return new Response(fixture.badImage ? 'broken' : fs.readFileSync('public' + photo), {
          headers: { 'Content-Type': 'image/webp' },
        });
    }
    if (url.origin === new URL(storedPhoto).origin) {
      if (fixture.noImageAccess) throw Error('private-signed-url');
      const bytes = fixture.wrongBytes ? new Uint8Array([1, 2, 3]) : fixture.uploads.at(-1)!.body;
      return new Response(bytes, { headers: { 'Content-Type': 'image/jpeg' } });
    }
    if (url.href === 'https://uploads.buffer.com/uploads') {
      fixture.uploads.push(init);
      return Response.json(
        { id: 'media', status: 'ready', type: 'image', mimeType: 'image/jpeg' },
        { status: 201 },
      );
    }
    if (url.origin === 'https://api.buffer.com') {
      const { query, variables } = JSON.parse(String(init.body));
      if (query.includes('createPost(')) {
        const request: CreateInput = variables.input;
        fixture.creates.push(request);
        const state = '.private/social/state.json';
        if (
          !fs.existsSync(state) ||
          !JSON.parse(fs.readFileSync(state, 'utf8')).some(
            (row: Remote) =>
              row.channelId === request.channelId &&
              row.status === 'unknown' &&
              row.dueAt === request.dueAt,
          )
        )
          fixture.durableIntent = false;
        if (fixture.rateLimit)
          return new Response('fixture-secret', { status: 429, headers: { 'retry-after': '60' } });
        if (fixture.reject)
          return Response.json({
            data: { createPost: { __typename: 'LimitReachedError', message: 'fixture-secret' } },
          });
        const post = {
          id: 'post-' + fixture.creates.length,
          channelId: request.channelId,
          dueAt: request.dueAt,
          text: request.text,
          status: 'scheduled',
          schedulingType: request.schedulingType,
          metadata: request.metadata?.pinterest,
          assets:
            fixture.omitImage || !query.includes('ImageAsset')
              ? []
              : [
                  {
                    id: 'stored-' + request.channelId,
                    type: 'image',
                    status: 'ready',
                    mimeType: 'image/jpeg',
                    source: storedPhoto + '?signed=private-signed-url',
                    image: { altText: request.assets[0].image.metadata.altText },
                  },
                ],
        };
        fixture.remote.push(post);
        if (fixture.loseResponse) throw new Error('fixture-secret');
        return Response.json({ data: { createPost: { __typename: 'PostActionSuccess', post } } });
      }
      if (query.includes('channels('))
        return Response.json({
          data: {
            account: {
              organizations: [
                {
                  id: 'org',
                  limits: { channels: fixture.organizationChannels, scheduledPosts: 10 },
                },
              ],
            },
            channels,
          },
        });
      if (query.includes('posts(')) {
        if (fixture.failRead) return Response.json({ errors: [{ message: 'fixture-secret' }] });
        const from = Number(variables.after || 0);
        const end = from + fixture.pageSize;
        return Response.json({
          data: {
            posts: {
              edges: fixture.remote.slice(from, end).map((node) => ({
                node: {
                  ...node,
                  sentAt: query.includes('sentAt') ? node.sentAt : undefined,
                  assets: query.includes('ImageAsset') ? node.assets : undefined,
                },
              })),
              pageInfo: { hasNextPage: end < fixture.remote.length, endCursor: String(end) },
            },
          },
        });
      }
    }
    if (links.includes(url.href))
      return new Response(
        fixture.publicPost
          ? '<meta property="og:url" content="' + url.href + '">'
          : '<title>Log in</title>',
        { headers: { 'Content-Type': 'text/html' } },
      );
    throw Error('Unexpected network destination');
  });
  return fixture;
}

test('publish requires the switch, exact release, clean inputs, working canonical, article and matching image', async (t) => {
  const f = setup(t);
  await assert.rejects(
    runSocial('publish', { BUFFER_ACCESS_TOKEN: 'fixture-secret' }),
    /KE_SOCIAL_PUBLISH/,
  );
  await assert.rejects(runSocial('publish', { KE_SOCIAL_PUBLISH: '1' }), /BUFFER_ACCESS_TOKEN/);
  assert.equal(f.calls.length, 0);
  for (const patch of [
    { commit: 'd'.repeat(40) },
    { branch: 'preview' },
    { checks: [] },
    { deployment: { status: 'failure' } },
  ]) {
    f.write('.private/reports/release-latest.json', { ...f.report, ...patch });
    await assert.rejects(runSocial('publish', env), /release|production/i);
  }
  f.write('.private/reports/release-latest.json', f.report);
  for (const file of ['data/social-queue.json', 'lib/social-link.ts', 'other-file.ts']) {
    f.dirty = file;
    await assert.rejects(runSocial('publish', env), /clean|commit/i, file);
  }
  f.dirty = '';
  const html = f.html;
  for (const pattern of [
    'rel="canonical"',
    '<article',
    'article-body',
    photo,
    'Your First',
    'data-campaign-id',
  ]) {
    f.html = html.replace(pattern, 'wrong');
    await assert.rejects(runSocial('publish', env), /public/i);
  }
  f.html = html.replace('Reviewed content', '   ');
  await assert.rejects(runSocial('publish', env), /public/i);
  f.html = html.replace('<head>', '<head><meta name="robots" content="noindex">');
  await assert.rejects(runSocial('publish', env), /public/i);
  f.html = html;
  f.badImage = true;
  await assert.rejects(runSocial('publish', env), /public/i);
  assert.equal(f.uploads.length + f.creates.length, 0);
  assert.equal(f.authLeak, false);
});

test('an older production deployment cannot authorize the campaign even with matching HTML', async (t) => {
  const f = setup(t);
  f.proof = productionProof(commit, '12345678.korea-experience.pages.dev');
  await assert.rejects(runSocial('publish', env), /production|release/i);
  assert.equal(f.uploads.length + f.creates.length, 0);
});

test('the approved destination is checked independently of the campaign link generator', async (t) => {
  setup(t);
  const campaign = campaigns()[0];
  const [pin, , threads] = campaign.posts;
  const { url } = pin;
  for (const invalid of [
    url.replace(origin, 'https://other.example'),
    url.replace(slug, 'other-guide'),
    url.replace('source=pinterest', 'source=threads'),
    url.replace('medium=social', 'medium=other'),
    url.replace('campaign=ke90', 'campaign=other'),
    url.replace('content=first-trip', 'content=other'),
    url + '&extra=field',
    url + '&utm_content=other',
    url + '#anchor',
  ]) {
    pin.url = invalid;
    await assert.rejects(verifyGuide(campaign), /destination|link/i, invalid);
  }
  pin.url = url;
  threads.text += '#anchor';
  await assert.rejects(verifyGuide(campaign), /destination|link/i);
});

test('sends the approved image through the upload service and schedules each automatic channel once', async (t) => {
  const f = setup(t);
  await runSocial('publish', env);
  assert.equal(f.uploads.length, 1);
  assert.equal(f.durableIntent, true);
  const headers = new Headers(f.uploads[0].headers);
  assert.equal(headers.get('tus-resumable'), '1.0.0');
  assert.equal(headers.get('content-type'), 'application/offset+octet-stream');
  assert.match(headers.get('upload-metadata')!, /organizationId b3Jn/);
  assert.equal(
    Number(headers.get('upload-length')),
    fs.statSync('.private/social/first-trip-v1.jpg').size,
  );
  assert.deepEqual(
    f.creates.map((p) => p.channelId),
    ['pin', 'ig', 'th'],
  );
  for (const p of f.creates) {
    assert.equal(p.schedulingType, 'automatic');
    assert.equal(p.mode, 'customScheduled');
    assert.equal(p.assets.length, 1, p.channelId);
    assert.equal(p.assets[0].image.id, 'media');
    assert.match(p.assets[0].image.metadata.altText, /Seoul Station/);
    assert.match(p.assets[0].image.metadata.altText, /Take Exit 7 to reach the venue/);
  }
  assert.equal(f.creates[0].metadata.pinterest!.boardServiceId, 'board');
  assert.match(f.creates[0].metadata.pinterest!.url, /utm_source=pinterest/);
  assert.deepEqual(f.creates[1].metadata.instagram, { type: 'post', shouldShareToFeed: true });
  assert.equal(f.creates[2].metadata, undefined, 'Threads must not attach a link preview');
  assert.equal(
    f.creates[2].text,
    `${entry.threads}\n\n${origin}${route}` +
      '?utm_source=threads&utm_medium=social&utm_campaign=ke90&utm_content=first-trip',
  );
  await runSocial('publish', env);
  assert.equal(f.creates.length, 3);
  assert.equal(f.uploads.length, 1);
  assert.equal(f.authLeak, false);
  const ledger = fs.readFileSync('.private/social/state.json', 'utf8');
  assert.match(ledger, /plan-first-trip/);
  assert.doesNotMatch(ledger, /fixture-secret/);
});

test('printed author and credit URL respond to separate photo changes below the travel tip', async (t) => {
  setup(t);
  const [original] = campaigns();
  const render = async (author: string, id: string) => {
    const photo = { ...original.photo, id, credit: { ...original.photo.credit, author } };
    const buffer = await renderCard({ ...original, photo });
    return sharp(buffer)
      .extract({ left: 70, top: 1184, width: 940, height: 86 })
      .greyscale()
      .raw()
      .toBuffer();
  };
  const baseline = await render('First photographer', 'guide-a');
  const authorChange = await render('Other photographer', 'guide-a');
  const linkChange = await render('First photographer', 'guide-b');
  const differences = (next: Buffer) =>
    baseline.reduce((n, p, i) => n + Number(Math.abs(next[i] - p) > 50), 0);
  assert.ok(differences(authorChange) > 50, 'The photographer credit is missing.');
  assert.ok(differences(linkChange) > 10, 'The image-specific credit link is missing.');
});

test('ignores personal Instagram, mismatched account and missing Pinterest board and never falls back to reminders', async (t) => {
  const f = setup(t);
  f.channels[0].metadata.boards = [];
  f.channels[1].type = 'profile';
  f.channels[2].serviceId = 'other';
  const result = await runSocial('publish', env);
  assert.equal(f.uploads.length + f.creates.length, 0);
  assert.equal(result.posts.filter((p) => p.status === 'held').length, 3);
});

test('remote pagination, the ten-outstanding limit and stale dates stop writes', async (t) => {
  const f = setup(t);
  f.pageSize = 4;
  for (const channelId of ['pin', 'ig', 'th'])
    for (let i = 0; i < 10; i++)
      f.remote.push({
        id: channelId + i,
        channelId,
        status: i === 9 ? 'sending' : 'scheduled',
        dueAt: '2099-12-20T03:00:00Z',
        text: 'Other post',
        schedulingType: 'automatic',
      });
  const full = await runSocial('publish', env);
  assert.equal(full.posts.filter((p) => p.status === 'held').length, 3);
  f.remote.length = 0;
  f.write('data/social-queue.json', [{ ...entry, day: '2001-01-01', expires: '2100-01-02' }]);
  const stale = await runSocial('publish', env);
  assert.equal(stale.posts.filter((p) => p.status === 'missed').length, 3);
  assert.equal(f.uploads.length + f.creates.length, 0);
});

test('lost mutation response is reconciled from remote evidence with no blind retries or credential output', async (t) => {
  const f = setup(t);
  f.loseResponse = true;
  const missing = await runSocial('publish', env);
  assert.equal(missing.posts.filter((p) => p.status === 'unknown').length, 3);
  assert.equal(JSON.stringify(missing).includes('fixture-secret'), false);
  assert.equal(
    fs.readFileSync('.private/social/state.json', 'utf8').includes('fixture-secret'),
    false,
  );
  f.loseResponse = false;
  const one = f.remote.pop()!;
  const found = await runSocial('publish', env);
  assert.equal(found.posts.filter((p) => p.status === 'scheduled').length, 2);
  assert.equal(found.posts.filter((p) => p.status === 'unknown').length, 1);
  assert.equal(f.creates.length, 3);
  f.remote.push(one);
  f.write('data/social-queue.json', []);
  const recovered = await runSocial('reconcile', env);
  assert.equal(recovered.posts.filter((p) => p.status === 'scheduled').length, 3);
  assert.equal(f.creates.length, 3);
});

test('a scheduled response without the required image reserves the slot but is unverified', async (t) => {
  const f = setup(t);
  f.omitImage = true;
  const result = await runSocial('publish', env);
  assert.equal(result.posts.filter((p) => p.status === 'unverified').length, 3);
  await runSocial('publish', env);
  assert.equal(f.creates.length, 3);
  assert.equal(f.uploads.length, 1);
});

test('recovery checks the actual uploaded card after a lost response and never creates a duplicate', async (t) => {
  const f = setup(t);
  f.loseResponse = true;
  await runSocial('publish', env);
  const thread = f.remote.find((post) => post.channelId === 'th')!;
  const saved = structuredClone(thread.assets!);
  f.loseResponse = false;
  f.write('data/social-queue.json', []);
  const check = async (expected: string) => {
    const result = await runSocial('reconcile', env);
    assert.equal(result.posts.find((p) => p.channel === 'threads')?.status, expected);
    assert.equal(f.creates.length, 3);
    assert.equal(f.uploads.length, 1);
    const ledger = fs.readFileSync('.private/social/state.json', 'utf8');
    assert.doesNotMatch(ledger + JSON.stringify(result), /private-signed-url|fixture-secret/);
  };
  thread.assets = [];
  await check('unverified');
  thread.assets = saved;
  f.wrongBytes = true;
  await check('unverified');
  f.wrongBytes = false;
  f.noImageAccess = true;
  await check('unverified');
  f.noImageAccess = false;
  await check('scheduled');
  thread.assets = [{ ...saved[0], image: { altText: 'Another card' } }];
  await check('unverified');
  thread.assets = [saved[0], saved[0]];
  await check('unverified');
  thread.assets = [
    { ...saved[0], source: 'https://buffer-media-uploads.s3.amazonaws.com.evil.example/file' },
  ];
  await check('unverified');
  assert.ok(!f.calls.some((url) => url.includes('evil.example')));
  thread.assets = saved;
  await check('scheduled');
  assert.equal(f.authLeak, false);
  t.mock.timers.setTime(Date.parse(day + 'T23:10:00Z'));
  markSent(f.remote);
  f.publicPost = true;
  thread.assets = [];
  await check('unverified');
});

test('an existing text-only post cannot satisfy image-bearing campaign recovery without a ledger', async (t) => {
  const f = setup(t);
  await runSocial('publish', env);
  fs.unlinkSync('.private/social/state.json');
  f.remote[2].assets = [];
  const result = await runSocial('publish', env);
  assert.equal(result.posts.find((p) => p.channel === 'threads')?.status, 'unverified');
  assert.equal(f.creates.length, 3);
  assert.equal(f.uploads.length, 1);
});

function markSent(posts: Remote[]) {
  for (const [i, post] of posts.entries()) {
    post.status = 'sent';
    post.sentAt = post.dueAt;
    post.externalLink = links[i];
  }
}

test('provider delivery is distinct from an actual public URL and notification delivery never qualifies', async (t) => {
  const f = setup(t);
  await runSocial('publish', env);
  markSent(f.remote);
  t.mock.timers.setTime(Date.parse(day + 'T23:10:00Z'));
  f.remote[0].externalLink = 'https://www.pinterest.com.evil.example/pin/123';
  f.remote[2].schedulingType = 'notification';
  f.write('data/social-queue.json', [{ ...entry, day: '2001-01-01', expires: '2001-01-02' }]);
  const login = await runSocial('reconcile', env);
  assert.equal(
    login.posts.some((p) => p.status === 'published'),
    false,
  );
  f.publicPost = true;
  const live = await runSocial('reconcile', env);
  assert.deepEqual(
    live.posts.filter((p) => p.status === 'published').map((p) => p.channel),
    ['instagram'],
  );
  assert.equal(f.creates.length, 3);
  assert.equal(
    f.calls.some((c) => c.includes('evil.example')),
    false,
  );
  assert.equal(f.authLeak, false);
});

test('sent posts must match the approved copy, destination, channel and slot even by ID', async (t) => {
  const f = setup(t);
  await runSocial('publish', env);
  f.publicPost = true;
  markSent(f.remote);
  const approved = structuredClone(f.remote);
  const expectUnverified = async () => {
    const result = await runSocial('publish', env);
    assert.deepEqual(
      result.posts.map((p) => p.status),
      ['unverified', 'unverified', 'unverified'],
    );
    assert.equal(f.creates.length, 3);
    assert.equal(
      f.calls.some((url) => links.includes(url)),
      false,
    );
  };
  await expectUnverified();
  t.mock.timers.setTime(Date.parse(day + 'T23:10:00Z'));
  f.remote[0].sentAt = day + 'T03:59:59Z';
  f.remote[1].sentAt = null;
  f.remote[2].sentAt = day + 'T23:10:01Z';
  await expectUnverified();
  f.remote = structuredClone(approved);
  f.remote[0].metadata!.url += '&extra=field';
  f.remote[1].text = 'Edited copy\n' + f.remote[1].text;
  f.remote[2].dueAt = day + 'T22:00:00Z';
  await expectUnverified();
  f.remote = structuredClone(approved);
  f.remote[0].channelId = 'ig';
  f.remote[1].schedulingType = 'notification';
  f.remote[2].text = f.remote[2].text.replace('ke90', 'other');
  await expectUnverified();
  f.remote = approved;
  const verified = await runSocial('reconcile', env);
  assert.equal(verified.posts.filter((p) => p.status === 'published').length, 3);
  assert.equal(f.creates.length, 3);
});

test('multiple remote matches after a lost response remain ambiguous without resubmission', async (t) => {
  const f = setup(t);
  f.loseResponse = true;
  await runSocial('publish', env);
  f.loseResponse = false;
  f.remote.push(...f.remote.map((post) => ({ ...post, id: 'duplicate-' + post.id })));
  const result = await runSocial('publish', env);
  assert.equal(result.posts.filter((p) => p.status === 'unknown').length, 3);
  assert.equal(f.creates.length, 3);
});

test('a later Buffer edit invalidates the old delivery receipt without another submission', async (t) => {
  const f = setup(t);
  await runSocial('publish', env);
  f.publicPost = true;
  markSent(f.remote);
  t.mock.timers.setTime(Date.parse(day + 'T23:10:00Z'));
  const verified = await runSocial('reconcile', env);
  assert.equal(verified.posts.filter((p) => p.status === 'published').length, 3);
  f.remote[0].metadata!.url = 'https://other.example';
  const result = await runSocial('publish', env);
  assert.equal(result.posts.find((p) => p.channel === 'pinterest')?.status, 'unverified');
  assert.equal(result.posts.filter((p) => p.status === 'published').length, 2);
  assert.equal(f.creates.length, 3);
});

test('a confirmed refusal retries at most three times, after checking remote history on each run', async (t) => {
  const f = setup(t);
  f.write('.private/social/accounts.json', { organizationId: 'org', threads: config.threads });
  f.reject = true;
  await runSocial('publish', env);
  f.failRead = true;
  await assert.rejects(runSocial('publish', env), /GraphQL/);
  assert.equal(f.creates.length, 1);
  f.failRead = false;
  for (let n = 0; n < 4; n++) await runSocial('publish', env);
  assert.equal(f.creates.length, 4);
  assert.equal(f.uploads.length, 4);
  for (const post of f.creates) assert.equal(post.assets[0].image.id, 'media');
});

test('an interrupted run never releases the lock for a second publisher', async (t) => {
  const f = setup(t);
  fs.writeFileSync('.private/social/delivery.lock', 'another-process');
  await assert.rejects(runSocial('publish', env), /lock/);
  assert.equal(f.calls.length, 0);
  assert.equal(fs.readFileSync('.private/social/delivery.lock', 'utf8'), 'another-process');
});

test('a remote schedule can be recovered without duplicating a campaign after a state backup was lost', async (t) => {
  const f = setup(t);
  await runSocial('publish', env);
  fs.unlinkSync('.private/social/state.json');
  await runSocial('publish', env);
  assert.equal(f.creates.length, 3);
  const previous = f.remote[0];
  previous.status = 'error';
  const failed = await runSocial('publish', env);
  assert.equal(failed.posts.find((p) => p.channel === 'pinterest')?.status, 'failed');
  assert.equal(f.creates.length, 3);
});

test('a throttled schedule stops the run and the next run respects Retry-After before any more requests', async (t) => {
  const f = setup(t);
  f.rateLimit = true;
  await assert.rejects(runSocial('publish', env), /limit/);
  assert.equal(f.creates.length, 1);
  const calls = f.calls.length;
  await assert.rejects(runSocial('publish', env), /limit/);
  assert.equal(f.calls.length, calls);
});

test('an unverified free plan blocks uploads, and paused, locked and reminder-only queues are held', async (t) => {
  const f = setup(t);
  f.organizationChannels = 10;
  await assert.rejects(runSocial('publish', env), /free/i);
  f.organizationChannels = 3;
  f.channels[0].isLocked = true;
  f.channels[1].metadata.defaultToReminders = true;
  f.channels[2].isQueuePaused = true;
  const result = await runSocial('publish', env);
  assert.equal(result.posts.filter((p) => p.status === 'held').length, 3);
  assert.equal(f.uploads.length + f.creates.length, 0);
});

test('an unresolved delivery reserves its queue slot even if the provider has not returned it yet', async (t) => {
  const f = setup(t);
  f.write('.private/social/accounts.json', { organizationId: 'org', threads: config.threads });
  f.loseResponse = true;
  await runSocial('publish', env);
  f.remote.length = 0;
  f.loseResponse = false;
  f.write('data/social-queue.json', [{ ...entry, version: 2, day: '2099-12-30' }]);
  for (let i = 0; i < 9; i++)
    f.remote.push({
      id: 'other-' + i,
      channelId: 'th',
      status: 'scheduled',
      dueAt: '2099-12-20T03:00:00Z',
      text: 'Other post',
      schedulingType: 'automatic',
    });
  await runSocial('publish', env);
  assert.equal(f.creates.length, 1);
});

test('a different remote post reserves its exact channel and time without blocking other channels', async (t) => {
  const f = setup(t);
  f.remote.push({
    id: 'other',
    channelId: 'ig',
    status: 'scheduled',
    dueAt: day + 'T20:00:00+09:00',
    text: 'Other campaign',
    schedulingType: 'automatic',
  });
  const result = await runSocial('publish', env);
  assert.equal(result.posts.find((p) => p.channel === 'instagram')?.status, 'held');
  assert.deepEqual(
    f.creates.map((p) => p.channelId),
    ['pin', 'th'],
  );
});

test('a replacement cannot reuse scheduled or uncertain ledger slots even when the remote queue changes', async (t) => {
  const f = setup(t);
  await runSocial('publish', env);
  f.remote.pop();
  f.remote[1].dueAt = day + 'T12:00:00Z';
  f.write('data/social-queue.json', [{ ...entry, version: 2 }]);
  const result = await runSocial('publish', env);
  assert.deepEqual(
    result.posts.filter((p) => p.version === 2).map((p) => p.status),
    ['held', 'held', 'held'],
  );
  assert.equal(f.creates.length, 3);
  assert.equal(f.uploads.length, 1);
});

test('a refused version cannot claim the replacement post in the same slot', async (t) => {
  const f = setup(t);
  f.write('.private/social/accounts.json', { organizationId: 'org', threads: config.threads });
  f.reject = true;
  await runSocial('publish', env);
  f.reject = false;
  f.write('data/social-queue.json', [{ ...entry, version: 2 }]);
  await runSocial('publish', env);
  const result = await runSocial('reconcile', env);
  assert.deepEqual(
    result.posts.map((p) => [p.version, p.status]),
    [
      [1, 'rejected'],
      [2, 'scheduled'],
    ],
  );
  assert.equal(f.creates.length, 2);
});

test('a rescheduled Buffer ID cannot be claimed by a new version at the new time', async (t) => {
  const f = setup(t);
  f.write('.private/social/accounts.json', { organizationId: 'org', threads: config.threads });
  await runSocial('publish', env);
  f.remote[0].dueAt = '2099-12-30T23:00:00Z';
  f.write('data/social-queue.json', [{ ...entry, version: 2, day: '2099-12-30' }]);
  const result = await runSocial('publish', env);
  assert.deepEqual(
    result.posts.filter((p) => p.channel === 'threads').map((p) => p.status),
    ['unverified', 'held'],
  );
  assert.equal(f.creates.length, 1);
});
