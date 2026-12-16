import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { runSocial } from '../scripts/social/delivery';

const day = '2099-12-31';
const slug = 'first-trip-to-korea-planning-guide';
const origin = 'https://koreaexperience.com';
const photo = '/images/editorial/seoul-station-exterior-1280.webp';
const route = '/blog/' + slug;
const commit = 'c'.repeat(40);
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
  pinterest: 'Save this checklist before booking.',
  instagram: 'Allow time to get from your airport to your hotel.',
  threads: 'Count the full days you have before booking timed visits.',
};
const networks = ['pinterest', 'instagram', 'threads'];
const config = {
  organizationId: 'org',
  pinterest: { id: 'pin', serviceId: 'owner-pin', boardServiceId: 'board' },
  instagram: { id: 'ig', serviceId: 'owner-ig' },
  threads: { id: 'th', serviceId: 'owner-th' },
};
interface Remote {
  id: string;
  channelId: string;
  dueAt: string;
  text: string;
  status: string;
  schedulingType: string;
  externalLink?: string;
  metadata?: { url: string };
}
interface CreateInput extends Remote {
  mode: string;
  assets: { image: { id: string; metadata: { altText: string } } }[];
  metadata: {
    url: string;
    pinterest?: { boardServiceId: string; url: string };
    instagram?: { type: string; shouldShareToFeed: boolean };
  };
}

function setup(t: TestContext) {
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
    deployment: { provider: 'Cloudflare Pages', environment: 'production', status: 'success' },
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
    dirty: false,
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
  };
  t.mock.method(childProcess, 'execFileSync', (_tool: string, args: string[]) =>
    args.includes('rev-parse') ? commit : fixture.dirty ? ' M data/social-queue.json' : '',
  );
  t.mock.method(globalThis, 'fetch', async (input: URL | string, init: RequestInit = {}) => {
    const url = new URL(input);
    const auth = new Headers(init.headers).get('authorization');
    const api = ['api.buffer.com', 'uploads.buffer.com'].includes(url.host);
    if (auth !== (api ? 'Bearer fixture-secret' : null)) fixture.authLeak = true;
    fixture.calls.push(url.href);
    if (url.origin === origin) {
      if (url.pathname === route)
        return new Response(fixture.html, { headers: { 'Content-Type': 'text/html' } });
      if (url.pathname === photo)
        return new Response(fixture.badImage ? 'broken' : fs.readFileSync('public' + photo), {
          headers: { 'Content-Type': 'image/webp' },
        });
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
              edges: fixture.remote.slice(from, end).map((node) => ({ node })),
              pageInfo: { hasNextPage: end < fixture.remote.length, endCursor: String(end) },
            },
          },
        });
      }
    }
    if (url.href === 'https://www.instagram.com/p/Abc123/')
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
  f.dirty = true;
  await assert.rejects(runSocial('publish', env), /clean|commit/i);
  f.dirty = false;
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
    if (p.channelId === 'th') assert.deepEqual(p.assets, []);
    else {
      assert.equal(p.assets[0].image.id, 'media');
      assert.match(p.assets[0].image.metadata.altText, /Seoul Station/);
    }
  }
  assert.equal(f.creates[0].metadata.pinterest!.boardServiceId, 'board');
  assert.match(f.creates[0].metadata.pinterest!.url, /utm_source=pinterest/);
  assert.deepEqual(f.creates[1].metadata.instagram, { type: 'post', shouldShareToFeed: true });
  assert.match(f.creates[2].text, /utm_source=threads/);
  await runSocial('publish', env);
  assert.equal(f.creates.length, 3);
  assert.equal(f.uploads.length, 1);
  assert.equal(f.authLeak, false);
  const ledger = fs.readFileSync('.private/social/state.json', 'utf8');
  assert.match(ledger, /plan-first-trip/);
  assert.doesNotMatch(ledger, /fixture-secret/);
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

test('provider delivery is distinct from an actual public URL and notification delivery never qualifies', async (t) => {
  const f = setup(t);
  await runSocial('publish', env);
  for (const post of f.remote) post.status = 'sent';
  f.remote[0].externalLink = 'https://www.pinterest.com.evil.example/pin/123';
  f.remote[1].externalLink = 'https://www.instagram.com/p/Abc123/';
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
  assert.equal(f.uploads.length, 0);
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
