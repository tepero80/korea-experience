import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { release } from '../scripts/growth/release';
import { deployedBudget, operationsForDay } from '../scripts/growth/operations';
import { placementFor } from '../lib/placements';
import adConfig from '../data/ad-config.json';
import { socialQueue as queue } from '../lib/social-queue';
import { buildProof, productionProof } from '../scripts/growth/deployment';
import { reviewPlacement } from '../lib/placements';

const domain = 'https://koreaexperience.com';
const base = '1'.repeat(40);
const commit = '2'.repeat(40);
const guide = '/blog/first-trip-to-korea-planning-guide';
const source = 'content/posts/first-trip-to-korea-planning-guide.md';
const pagesHost = 'abcdef12.korea-experience.pages.dev';

test('only the main Pages build for this project creates the deployment token', () => {
  const env = {
    CF_PAGES: '1',
    CF_PAGES_BRANCH: 'main',
    CF_PAGES_COMMIT_SHA: commit,
    CF_PAGES_URL: 'https://' + pagesHost,
  };
  const proof = buildProof(env);
  assert.match(proof!, /^[a-f0-9]{64}$/);
  assert.equal(buildProof({ ...env, CF_PAGES_BRANCH: 'preview' }), null);
  assert.equal(buildProof({}), null);
  assert.throws(() => buildProof({ ...env, CF_PAGES_URL: 'https://abcdef12.another.pages.dev' }));
  assert.notEqual(proof, productionProof(base, pagesHost));
  assert.notEqual(proof, productionProof(commit, 'abcd1234.korea-experience.pages.dev'));
});

test('a zero baseline cannot mask another task falling ten percent', () => {
  const cohort = { pageViews: 1000, estimatedUsd: 1, readingRate: 0.5, completionRate: 0.6 };
  for (const [unknown, known] of [
    ['readingRate', 'completionRate'],
    ['completionRate', 'readingRate'],
  ] as const) {
    const control = { ...cohort, [unknown]: 0 };
    assert.equal(reviewPlacement({ days: 14, control, variant: control }), 'unverified');
    assert.equal(
      reviewPlacement({
        days: 14,
        control,
        variant: { ...control, [known]: control[known] * 0.9 },
      }),
      'revert',
    );
  }
});

test('weekly capacity includes prelaunch work and compares verified builds across seven days', () => {
  const now = new Date('2026-12-17T04:00:00Z');
  const update = { id: 'guide', type: 'update' as const, route: '/blog/first' };
  const day = operationsForDay(now, [
    { day: '2026-12-16', guides: [update] },
    { day: '2026-12-13', guides: [{ ...update, id: 'earlier' }] },
    { day: '2026-12-17', guides: [{ ...update, type: 'new', id: 'second' }] },
  ]);
  assert.equal(day.updatedThisWeek, 1);
  assert.equal(day.improvedGuides, 0);
  assert.equal(day.updatesRemainingThisWeek, 4);
  assert.equal(day.upcoming[0].day, '2026-12-28');
  const launch = operationsForDay(new Date('2026-12-28T04:00:00Z'), [
    { day: '2026-12-28', guides: [{ ...update, type: 'new' }] },
  ]);
  assert.equal(launch.upcoming[0].day, '2026-12-29');
  const builds = [
    { day: '2026-12-17', exportFiles: 14023 },
    { day: '2026-12-10', exportFiles: 13993 },
    { day: '2026-12-10', exportFiles: 14003 },
    { day: '2026-12-19', exportFiles: 14039 },
  ];
  assert.equal(deployedBudget('2026-12-09', builds), null);
  assert.equal(deployedBudget('2026-12-12', builds)?.weeklyDelta, null);
  assert.deepEqual(deployedBudget(day.today, builds), {
    asOf: '2026-12-17',
    exportFiles: 14023,
    priorAsOf: '2026-12-10',
    weeklyDelta: 20,
    filesUntilWarning: -23,
    filesUntilBlock: 1977,
  });
});

test('only current Pages, health and public article evidence can release and notify once', async (t) => {
  const original = process.cwd();
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'ke-release-'));
  t.after(() => {
    process.chdir(original);
    fs.rmSync(cwd, { force: true, recursive: true });
  });
  process.chdir(cwd);
  for (const folder of ['.private/reports', 'public', 'out/blog'])
    fs.mkdirSync(folder, { recursive: true });
  const root = '.private/reports/';
  const latest = root + 'release-latest.json';
  const read = (file: string) => JSON.parse(fs.readFileSync(file, 'utf8'));
  const previous = { commit: base, domain, branch: 'main' };
  fs.writeFileSync(latest, JSON.stringify(previous));
  fs.writeFileSync('public/indexnow.txt', 'testowner1234');
  const otherSlug = 'gwangjang-market-complete-food-guide';
  const registryOnly = '/blog/' + otherSlug;
  const unchanged = 'seoul-3-day-itinerary-perfect-first-time-visitor-guide-2026';
  const preview = '/images/cards/' + unchanged + '.jpg';
  const image = '/images/cards/' + guide.slice('/blog/'.length) + '.jpg';
  const images = [
    image,
    ...Array.from({ length: 6 }, (_, i) => '/images/cards/test-' + i + '.jpg'),
  ];
  fs.mkdirSync('out/images/cards', { recursive: true });
  for (const asset of images) fs.writeFileSync('out' + asset, 'approved image');
  let liveImage = 'approved image';
  let bodyChange = true;
  const html = (
    route: string,
    content = '<h1>Guide</h1><article class="article-body"><p>Checked</p></article>',
  ) => `<link rel="canonical" href="${domain + route}">${content}`;
  for (const route of [guide, '/play', ...queue.map((campaign) => '/blog/' + campaign.slug)])
    fs.writeFileSync('out' + route + '.html', html(route));
  const other = html(
    registryOnly,
    `<nav><a href="/menu">Menu</a></nav>
    <header class="article-header" data-campaign-id="market-trip"><h1>Guide</h1></header>
    <p class="opening-answer">Use the correct exit</p>
    <figure class="article-cover"><img src="/images/market.webp" alt="Market"
      srcSet="/images/small.webp 640w, /images/market.webp 1280w"></figure>
    <section aria-labelledby="route-heading"><a href="https://map.naver.com/p/search/market">Naver Map</a></section>
    <article class="article-body">
      <p>Checked <a href="/blog/itinerary">Plan the day</a></p>
      <p><a href="mailto:guide@example.com">guide@example.com</a> or raw@example.com</p>
    </article>
    <div class="place-card"><div><a href="https://map.kakao.com/link/map/market,37,127">Kakao Map</a></div></div>
    <section class="source-box"><a href="https://example.com/?a=1&amp;b=2">Official source</a></section>
    <section class="next-steps"><a href="/blog/food">Food</a></section>`,
  );
  fs.writeFileSync('out' + registryOnly + '.html', other);
  let liveOther = other;
  let playIsLive = true;
  const check = {
    head_sha: commit,
    name: 'Cloudflare Pages',
    app: { slug: 'cloudflare-workers-and-pages' },
    status: 'completed',
    conclusion: 'success',
    completed_at: '2026-01-02T00:00:00Z',
    output: {
      title: 'Deployed successfully',
      summary: 'Preview URL <a href="https://' + pagesHost + '">View build</a>',
    },
  };
  function health(at: string) {
    fs.writeFileSync(
      root + 'health-latest.json',
      JSON.stringify({
        base: domain,
        at,
        checks: [{ route: '/', ok: true }],
      }),
    );
  }
  let liveProof = productionProof(commit, pagesHost);
  let remote = base;
  let body = html(guide);
  let response = 202;
  const submissions: string[][] = [];
  t.mock.method(childProcess, 'execFileSync', (tool: string, args: string[]) => {
    if (tool === 'gh' && args[1]?.endsWith(commit + '/check-runs'))
      return JSON.stringify({ check_runs: [check] });
    assert.equal(tool, 'git');
    switch (args[0]) {
      case 'rev-parse':
        return commit;
      case 'status':
      case 'merge-base':
        return '';
      case 'ls-remote':
        return remote + '\trefs/heads/main';
      case 'diff': {
        assert.ok(args.includes('--no-renames'));
        const files = ['data/editorial.json', 'data/card-credits.json'];
        if (bodyChange) files.push(source, ...images.map((asset) => 'public' + asset));
        if (args.includes('--raw'))
          return files.map((file) => ':100644 100644 1111111 2222222 M\0' + file + '\0').join('');
        return files.join('\n');
      }
      case 'ls-tree':
        if (args.includes('public/images/cards'))
          return '100644 blob ' + base + '\tpublic' + preview + '\0';
        return source;
      case 'show':
        if (args[1].endsWith(':public/content-catalog.json'))
          return JSON.stringify([
            { slug: guide.slice(6) },
            { slug: otherSlug, id: 'market' },
            { slug: unchanged },
          ]);
        if (args[1].endsWith(':data/card-credits.json'))
          return JSON.stringify({
            [unchanged]: {
              src: preview,
              fingerprint: (args[1].startsWith(base) ? '1' : '2').repeat(64),
            },
          });
        if (args[1].endsWith(':data/editorial.json'))
          return JSON.stringify({
            [otherSlug]: {
              id: 'market',
              answer: args[1].startsWith(base) ? 'Old' : 'Use the correct exit',
            },
          });
        if (args[1].endsWith(':data/social-queue.json')) return '[]';
        if (args[1].startsWith(commit + ':')) return '---\ndate: 2026-01-01\n---\nChecked';
        return '---\ndraft: false\n---\nPrevious edition';
      default:
        assert.fail('Unexpected command');
    }
  });
  const active = { route: 0, asset: 0 };
  const peak = { route: 0, asset: 0 };
  const requestedAssets: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    if (options.method === 'POST') {
      assert.equal(url, 'https://api.indexnow.org/indexnow');
      submissions.push(JSON.parse(String(options.body)).urlList);
      return new Response('', { status: response });
    }
    const target = new URL(url);
    assert.equal(target.origin, domain);
    if (target.pathname === '/release-proof.txt') return new Response(liveProof);
    if (target.pathname === '/indexnow.txt') return new Response('testowner1234');
    const kind = images.includes(target.pathname) ? 'asset' : 'route';
    if (kind === 'asset') requestedAssets.push(target.pathname);
    peak[kind] = Math.max(peak[kind], ++active[kind]);
    await setImmediate();
    if (target.pathname === guide || (target.pathname === image && liveImage !== 'stale'))
      await setImmediate();
    active[kind]--;
    if (kind === 'asset')
      return new Response(target.pathname === image ? liveImage : 'approved image');
    if (!playIsLive && target.pathname === '/play') return new Response('Not found', {status:404});
    if (target.pathname === registryOnly)
      return new Response(liveOther, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    return new Response(target.pathname === guide ? body : html(target.pathname), {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  });
  await release('preflight');
  await assert.rejects(release('record'), /GitHub main/);
  remote = commit;
  check.head_sha = base;
  await assert.rejects(release('record'), /Cloudflare Pages/);
  check.head_sha = commit;
  check.app.slug = 'unrelated';
  await assert.rejects(release('record'), /Cloudflare Pages/);
  check.app.slug = 'cloudflare-workers-and-pages';
  health('2026-01-01T23:59:59Z');
  await assert.rejects(release('record'), /npm run health/);
  health('2026-01-02T00:00:01Z');
  for (const invalidProof of [
    'not-production',
    productionProof(base, pagesHost),
    productionProof(commit, 'abcd1234.korea-experience.pages.dev'),
  ]) {
    liveProof = invalidProof;
    await assert.rejects(release('record'), /Production domain/);
  }
  liveProof = productionProof(commit, pagesHost);
  for (const wrong of [
    html(guide).replace('Checked', 'Old body'),
    html('/blog/other'),
    html(guide) + '<meta name="robots" content="noindex">',
    html(guide) + '<link rel="canonical" href="' + domain + guide + '">',
  ]) {
    body = wrong;
    await assert.rejects(release('record'), /mismatch/);
  }
  assert.deepEqual(submissions, []);
  assert.deepEqual(read(latest), previous);
  assert.equal(fs.existsSync(root + 'url-tracking.json'), false);
  body = html(guide);
  liveOther = other.replace('Use the correct exit', 'Old');
  await assert.rejects(release('record'), /mismatch/);
  bodyChange = false;
  await assert.rejects(release('record'), /mismatch/);
  for (const [name, current, stale] of [
    ['source URL', 'b=2', 'b=1'],
    ['place coordinates', 'market,37,127', 'market,36,127'],
    ['opening directions', 'search/market', 'search/station'],
    ['in-body link', '/blog/itinerary', '/blog/old'],
    ['recommended guide', '/blog/food', '/blog/old'],
    ['campaign ID', 'market-trip', 'old-trip'],
    ['responsive photo', 'small.webp', 'old.webp'],
    ['email recipient', 'mailto:guide@', 'mailto:old@'],
  ]) {
    await t.test('rejects stale ' + name + ' with unchanged text', async () => {
      liveOther = other.replace(current, stale);
      await assert.rejects(release('record'), {
        message: 'Public content or canonical mismatch: ' + registryOnly,
      });
    });
  }
  assert.deepEqual(read(latest), previous);
  assert.deepEqual(submissions, []);
  bodyChange = true;
  const encoded = '5334263a373613362b323e233f367d303c3e';
  liveOther = other
    .replace('/menu', '/another-menu')
    .replace('&amp;', '&#38;')
    .replace('640w, ', '640w,')
    .replace('mailto:guide@example.com', '/cdn-cgi/l/email-protection#' + encoded)
    .replace(
      'guide@example.com',
      `<span class="__cf_email__" data-cfemail="${encoded}">[email protected]</span>`,
    )
    .replace(
      'raw@example.com',
      '<a href="/cdn-cgi/l/email-protection" class="__cf_email__" data-cfemail="5321322413362b323e233f367d303c3e">[email protected]</a>',
    );
  playIsLive = false;
  await assert.rejects(release('record'),/canonical mismatch: \/play/);
  assert.deepEqual(read(latest),previous);
  assert.equal(submissions.length,0);
  playIsLive=true;
  liveImage = 'stale';
  await assert.rejects(release('record'), /image mismatch/);
  assert.ok(peak.route >= 2 && peak.route <= 6);
  assert.equal(peak.asset, 6);
  assert.deepEqual(active, { route: 0, asset: 0 });
  assert.deepEqual(requestedAssets, images.slice(0, 6));
  assert.deepEqual(read(latest), previous);
  assert.equal(fs.existsSync(root + 'growth-releases.json'), false);
  assert.equal(fs.existsSync(root + 'url-tracking.json'), false);
  assert.deepEqual(submissions, []);
  liveImage = 'approved image';
  response = 429;
  await assert.rejects(release('record'), /429/);
  assert.equal(read(latest).commit, commit);
  assert.deepEqual(read(root + 'releases/' + base + '.json'), previous);
  response = 202;
  await release('record');
  await release('record');
  assert.deepEqual(submissions, [[domain + guide], [domain + guide]]);
  const saved = read(root + 'growth-releases.json');
  assert.equal(saved.length, 1);
  assert.equal(saved[0].indexNow.status, 202);
  assert.equal(saved[0].guides.length, 1);
  assert(!saved[0].checkedGuides.includes(unchanged));
  const checked = read(latest).checks.map((c: { route: string }) => c.route);
  assert.deepEqual(checked.slice(0, 3), ['/', guide, registryOnly]);
  assert.deepEqual(checked.slice(-images.length), images);
  assert.equal(read(root + 'url-tracking.json')[0].substantiveUpdates.length, 1);
});

test('a URL cannot establish a social release before both public verification and delivery', () => {
  const now = new Date('2026-12-28T12:00:00Z');
  const published = {
    status: 'published',
    dueAt: '2026-12-28T04:00:00Z',
    verifiedAt: '2026-12-28T04:01:00Z',
    externalLink: 'https://www.pinterest.com/pin/123/',
  };
  for (const change of [
    { status: 'scheduled' },
    { verifiedAt: undefined },
    { verifiedAt: '2026-12-28T03:59:59Z' },
    { verifiedAt: '2026-12-28T14:00:00Z' },
    { dueAt: '2026-12-28T15:00:00Z' },
    { externalLink: undefined },
  ])
    assert.equal(operationsForDay(now, [], [{ ...published, ...change }]).socialPosts, 0);
  assert.equal(operationsForDay(now, [], [published, published]).socialPosts, 1);
});

test('a second ad requires its own distinct approved slot', () => {
  const trial = {
    start: '2027-02-01',
    end: '2027-02-14',
    control: ['guide-a'],
    treatment: { 'guide-b': 'next' },
    mode: 'second' as const,
  };
  const post = { slug: 'guide-b', readTime: '6 min read', indexable: true, reviewed: true };
  assert.throws(
    () => placementFor(post, [], { ...trial, secondSlot: adConfig.articleSlot }),
    /slot/,
  );
  assert.equal(placementFor(post, [], { ...trial, secondSlot: '1234512345' })?.kind, 'second');
});
