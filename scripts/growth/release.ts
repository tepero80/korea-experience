import childProcess from 'node:child_process';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5';
import { SITE_CONFIG } from '../../lib/constants';
import { getAllPosts } from '../../lib/posts';
import { activeCampaigns, socialQueue } from '../../lib/social-queue';
import { assertProductionProof } from './deployment';
import { selectScope } from '../quality/scope.mjs';
import { localDate, analyticsZone } from '../reporting/growth-goals';
import type { TrackedInspection } from '../reporting/inspection-checkpoints';
import {
  addCheckpoint,
  checkCadence,
  notifyIndexNow,
  releasePages,
  type GuideChange,
  type ReleaseDay,
} from './publication';

const root = '.private/reports';
const origin = SITE_CONFIG.url;
const repository = 'tepero80/korea-experience';
const latest = root + '/release-latest.json';
const archive = root + '/growth-releases.json';
const guideAsset = /^public\/images\/(?:editorial|cards)\/[a-z0-9-]+\.(?:jpe?g|png|webp)$/;
type Receipt = ReleaseDay & {
  commit: string;
  at: string;
  notify: string[];
  checkedGuides?: string[];
  checkedAssets?: string[];
  exportFiles?: number;
  indexNow?: { status: number; at: string };
};

function read<T>(file: string, fallback: T): T {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
}

function save(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600, flush: true });
  fs.renameSync(temp, file);
}

function command(executable: string, ...args: string[]) {
  return childProcess
    .execFileSync(executable, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 45000,
    })
    .trim();
}

async function verifiedDeployment(commit: string) {
  if (command('git', 'ls-remote', 'origin', 'refs/heads/main').split(/\s/)[0] !== commit)
    throw Error('GitHub main does not match the local release.');
  const runs = JSON.parse(command('gh', 'api', `repos/${repository}/commits/${commit}/check-runs`));
  const check = runs.check_runs.find(
    (row: { name: string; head_sha: string; app?: { slug?: string } }) =>
      row.name === 'Cloudflare Pages' &&
      row.app?.slug === 'cloudflare-workers-and-pages' &&
      row.head_sha === commit,
  );
  if (
    check?.status !== 'completed' ||
    check.conclusion !== 'success' ||
    !(Date.parse(check.completed_at) <= Date.now()) ||
    !check.output?.title?.includes('Deployed successfully')
  )
    throw Error('Cloudflare Pages has not confirmed a successful deployment for this commit.');
  const host = check.output.summary?.match(
    /https:\/\/([a-f0-9]{8}\.korea-experience\.pages\.dev)\b/,
  )?.[1];
  if (!host) throw Error('Cloudflare Pages has not identified this project deployment.');
  await assertProductionProof(commit, host);
  return {
    provider: 'Cloudflare Pages',
    environment: 'production',
    status: 'success',
    completedAt: check.completed_at as string,
    githubCheck: check.id,
    host,
  };
}

function changes(base: string, commit: string) {
  if (!/^[a-f0-9]{40}$/.test(base)) throw Error('A verified previous release commit is required.');
  command('git', 'merge-base', '--is-ancestor', base, commit);
  const files = command(
    'git',
    'diff',
    '--no-renames',
    '--name-only',
    '--diff-filter=AM',
    base,
    commit,
  ).split('\n');
  const prior = new Set(
    command('git', 'ls-tree', '-r', '--name-only', base, 'content').split('\n'),
  );
  const posts = new Map(getAllPosts().map((post) => [post.slug, post]));
  const guides: GuideChange[] = [];
  for (const file of files) {
    const slug = /^content\/(?:posts|deep-dive)\/([a-z0-9-]+)\.md$/.exec(file)?.[1];
    if (!slug) continue;
    const post = posts.get(slug);
    if (!post) continue;
    const oldPath = ['content/posts/', 'content/deep-dive/']
      .map((folder) => folder + slug + '.md')
      .find((name) => prior.has(name));
    const old = oldPath ? matter(command('git', 'show', base + ':' + oldPath)) : null;
    const isNew = !old || old.data.draft === true || old.data.status === 'draft';
    if (isNew && (!post.reviewed || post.publicationStatus !== 'verified-release'))
      throw Error('New guide requires a reviewed release record: ' + slug);
    guides.push({
      id: post.id,
      route: '/blog/' + slug,
      type: isNew ? 'new' : 'update',
      indexable: post.indexable,
    });
  }
  const notify = guides.filter((guide) => guide.indexable).map(({ route }) => route);
  for (const route of releasePages) {
    if (files.includes('app/(english)' + route + '/page.tsx')) notify.push(route);
  }
  const checkedAssets = files.filter((file) => guideAsset.test(file));
  const registryChanged = files.some((file) => file.startsWith('data/') && file.endsWith('.json'));
  const impact =
    registryChanged || checkedAssets.length ? selectScope({ base, head: commit }) : null;
  if (impact?.comparisonFailed) throw Error('Verify the release comparison before publishing.');
  const checkedGuides = impact?.slugs.filter((slug) => posts.has(slug)) ?? [];
  return { guides, notify, checkedGuides, checkedAssets };
}

// Pages can obfuscate both visible addresses and mailto targets. The first byte is the XOR key.
function pagesEmail(token: string) {
  const bytes = Buffer.from(token, 'hex');
  for (let i = 1; i < bytes.length; i++) bytes[i] ^= bytes[0];
  return bytes.toString('utf8', 1);
}

function pageIdentity(html: string) {
  let canonical = '',
    title = '',
    article = '',
    noindex = false;
  let canonicalCount = 0;
  const supporting: string[][] = [];
  const textBlocks = ['opening-answer', 'answer-conditions', 'place-card', 'source-box'];
  const linkBlocks = [
    'article-body',
    'article-cover',
    'article-destinations',
    'guide-tools',
    'next-steps',
  ];
  function text(node: Tree.Node): string {
    if ('value' in node) return node.value;
    if ('tagName' in node) {
      if (node.tagName === 'script') return '';
      const email = node.attrs.find((a) => a.name === 'data-cfemail');
      if (email) return pagesEmail(email.value);
    }
    return 'childNodes' in node ? node.childNodes.map(text).join('') : '';
  }
  function visit(node: Tree.Node, inGuide = false) {
    if ('tagName' in node) {
      const attr = Object.fromEntries(node.attrs.map((a) => [a.name, a.value]));
      if (node.tagName === 'link' && attr.rel === 'canonical') {
        canonicalCount++;
        canonical = attr.href;
      }
      if (
        node.tagName === 'meta' &&
        ['robots', 'googlebot'].includes(attr.name) &&
        /noindex/i.test(attr.content)
      )
        noindex = true;
      if (node.tagName === 'h1') title = text(node);
      const classes: string[] = attr.class?.split(/\s+/) ?? [];
      const block = classes.find((c) => textBlocks.includes(c));
      if (block) supporting.push([block, text(node)]);
      if (node.tagName === 'article' && classes.includes('article-body')) article = text(node);
      if (node.tagName === 'header' && attr['data-campaign-id'])
        supporting.push(['campaign', attr['data-campaign-id']]);
      inGuide ||=
        !!block ||
        classes.some((c) => linkBlocks.includes(c)) ||
        attr['aria-labelledby'] === 'route-heading';
      if (inGuide && node.tagName === 'a' && attr.href) {
        // Plain addresses acquire a wrapper link. Only an encoded fragment denotes a mailto.
        const protectedText = attr.href === '/cdn-cgi/l/email-protection' && attr['data-cfemail'];
        const token = attr.href.match(/^\/cdn-cgi\/l\/email-protection#([a-f0-9]+)$/i)?.[1];
        if (!protectedText)
          supporting.push(['href', token ? 'mailto:' + pagesEmail(token) : attr.href]);
      }
      if (node.tagName === 'img' && attr.src?.startsWith('/images/')) {
        const srcset = inGuide
          ? attr.srcset?.trim().replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ')
          : '';
        supporting.push(['img', attr.src, attr.alt ?? '', srcset ?? '']);
      }
    }
    if ('childNodes' in node) node.childNodes.forEach((child) => visit(child, inGuide));
  }
  visit(parse(html));
  return {
    canonical: canonicalCount === 1 ? canonical : '',
    title,
    article,
    noindex,
    supporting: JSON.stringify(supporting),
  };
}

function fetchPublic(route: string) {
  return fetch(origin + route, {
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
    headers: { 'User-Agent': 'KoreaExperienceOwnerHealthCheck/1.0' },
  });
}

async function checkRoute(route: string, indexable: boolean) {
  const expected = pageIdentity(fs.readFileSync('out' + route + '.html', 'utf8'));
  const response = await fetchPublic(route);
  const result = pageIdentity(await response.text());
  const canonical = result.canonical === origin + route && result.canonical === expected.canonical;
  const ok =
    response.status === 200 &&
    response.headers.get('content-type')?.includes('text/html') &&
    canonical &&
    result.noindex === !indexable &&
    expected.noindex === !indexable &&
    (!indexable || !/noindex/i.test(response.headers.get('x-robots-tag') ?? '')) &&
    result.title &&
    result.title === expected.title &&
    result.article === expected.article &&
    result.supporting === expected.supporting &&
    (!route.startsWith('/blog/') || !!result.article);
  if (!ok) throw Error('Public content or canonical mismatch: ' + route);
  return { route, status: response.status, canonical, ok };
}

async function checkAsset(file: string) {
  if (!guideAsset.test(file)) throw Error('Invalid release asset.');
  const route = file.slice('public'.length);
  const response = await fetchPublic(route);
  if (
    response.status !== 200 ||
    !fs.readFileSync('out' + route).equals(Buffer.from(await response.arrayBuffer()))
  )
    throw Error('Public image mismatch: ' + route);
  return { route, status: response.status, ok: true };
}

async function checkBatches<T, R>(items: T[], check: (item: T) => Promise<R>) {
  const results: R[] = [];
  const limit = 6;
  for (let i = 0; i < items.length; i += limit) {
    // Drain in-flight requests before releasing the lock, even if one verification failed.
    const batch = await Promise.allSettled(items.slice(i, i + limit).map(check));
    for (const result of batch) {
      if (result.status === 'rejected') throw result.reason;
      results.push(result.value);
    }
  }
  return results;
}

async function run(mode: 'record' | 'preflight') {
  const commit = command('git', 'rev-parse', 'HEAD');
  if (command('git', 'status', '--porcelain', '--untracked-files=all'))
    throw Error('Verify a clean committed checkout before releasing.');
  const previous = read(latest, { commit: '', branch: '', domain: '' });
  if (
    previous.branch !== 'main' ||
    previous.domain !== origin ||
    !/^[a-f0-9]{40}$/.test(previous.commit)
  )
    throw Error('Missing the private production baseline. Check the last known live commit.');
  const history = read<Receipt[]>(archive, []);
  let receipt = history.find((item) => item.commit === commit);
  const {
    guides,
    notify,
    checkedGuides = [],
    checkedAssets = [],
  } = receipt ?? changes(previous.commit, commit);
  const deployment = mode === 'record' ? await verifiedDeployment(commit) : null;
  const day = localDate(deployment ? new Date(deployment.completedAt) : new Date(), analyticsZone);
  checkCadence(day, guides, history);
  console.log(
    `${day} in Korea · ${guides.length} changed guides · ${notify.length} IndexNow candidates.`,
  );
  if (!deployment) return;
  const health = read(root + '/health-latest.json', {
    base: '',
    at: '',
    checks: [] as { route: string; ok: boolean }[],
  });
  if (
    health.base !== origin ||
    !(Date.parse(health.at) >= Date.parse(deployment.completedAt)) ||
    Date.parse(health.at) > Date.now() ||
    !health.checks.length ||
    !health.checks.every((c) => c.ok)
  )
    throw Error('Run npm run health successfully on the current production release first.');
  const routes = new Map(guides.map((guide) => [guide.route, guide.indexable !== false]));
  const affected = new Set(checkedGuides);
  for (const post of getAllPosts()) {
    if (affected.has(post.slug)) routes.set('/blog/' + post.slug, post.indexable);
  }
  routes.set('/play', true);
  for (const route of notify) routes.set(route, true);
  for (const entry of activeCampaigns(socialQueue)) {
    if (entry.approved && entry.rightsApproved) routes.set('/blog/' + entry.slug, true);
  }
  const checks = [
    ...(await checkBatches([...routes], ([route, indexable]) => checkRoute(route, indexable))),
    ...(await checkBatches(checkedAssets, checkAsset)),
  ];
  await assertProductionProof(commit, deployment.host);
  const at = new Date().toISOString();
  const exportFiles = read(root + '/export-budget.json', {
    count: undefined as number | undefined,
  }).count;
  if (!receipt) {
    receipt = { commit, day, at, guides, notify, checkedGuides, checkedAssets, exportFiles };
    history.push(receipt);
    save(archive, history);
  }
  const trackingFile = root + '/url-tracking.json';
  const tracking = read<TrackedInspection[]>(trackingFile, []);
  for (const guide of guides) {
    if (guide.indexable === false) continue;
    const i = tracking.findIndex((item) => item.url === origin + guide.route);
    const next = addCheckpoint(tracking[i], guide, { commit, verifiedAt: receipt.at });
    if (i < 0) tracking.push(next);
    else tracking[i] = next;
  }
  save(trackingFile, tracking);
  const report = {
    at,
    commit,
    branch: 'main',
    domain: origin,
    deployment,
    healthAt: health.at,
    checks: [...health.checks.filter((c) => !routes.has(c.route)), ...checks],
    exportFiles: receipt.exportFiles ?? null,
    guides,
  };
  if (previous.commit !== commit) save(root + '/releases/' + previous.commit + '.json', previous);
  save(latest, report);
  if (notify.length && !receipt.indexNow) {
    const status = await notifyIndexNow(
      notify,
      fs.readFileSync('public/indexnow.txt', 'utf8').trim(),
    );
    receipt.indexNow = { status, at: new Date().toISOString() };
    save(archive, history);
  }
  console.log(
    'Verified production and saved checkpoints. IndexNow response:',
    receipt.indexNow?.status ?? 'not due',
  );
}

export async function release(mode: string = 'preflight') {
  if (mode !== 'preflight' && mode !== 'record') throw Error('Choose preflight or record.');
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  const lock = root + '/release.lock';
  const fd = fs.openSync(lock, 'wx', 0o600);
  try {
    await run(mode);
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(lock);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  release(process.argv.length > 3 ? '' : process.argv[2]).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
