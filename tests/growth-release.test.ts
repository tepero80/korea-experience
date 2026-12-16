import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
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
  assert.equal(day.upcoming[0].day, '2026-12-18');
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
  const html = (route: string) =>
    '<link rel="canonical" href="' +
    domain +
    route +
    '"><h1>Guide</h1><article class="article-body"><p>Checked</p></article>';
  for (const route of [guide, ...queue.map((campaign) => '/blog/' + campaign.slug)])
    fs.writeFileSync('out' + route + '.html', html(route));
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
      case 'diff':
        assert.ok(args.includes('--no-renames'));
        return source;
      case 'ls-tree':
        return source;
      case 'show':
        return '---\ndraft: false\n---\nPrevious edition';
      default:
        assert.fail('Unexpected command');
    }
  });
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
  assert.equal(read(root + 'url-tracking.json')[0].substantiveUpdates.length, 1);
});

test('a URL cannot establish a social release before both public verification and delivery', () => {
  const now = new Date('2026-12-18T12:00:00Z');
  const published = {
    status: 'published',
    dueAt: '2026-12-18T04:00:00Z',
    verifiedAt: '2026-12-18T04:01:00Z',
    externalLink: 'https://www.pinterest.com/pin/123/',
  };
  for (const change of [
    { status: 'scheduled' },
    { verifiedAt: undefined },
    { verifiedAt: '2026-12-18T03:59:59Z' },
    { verifiedAt: '2026-12-18T14:00:00Z' },
    { dueAt: '2026-12-18T15:00:00Z' },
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
