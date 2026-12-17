import childProcess from 'node:child_process';
import fs from 'node:fs';
import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5';
import { assertProductionProof } from '../growth/deployment';
import { origin, SocialError, type Campaign, type Channel } from './campaign';

function* elements(node: Tree.Node): Generator<Tree.Element> {
  if ('tagName' in node) yield node;
  if ('childNodes' in node) for (const child of node.childNodes) yield* elements(child);
}

function attr(element: Tree.Element, name: string) {
  return element.attrs.find((item) => item.name === name)?.value;
}

function publicRead(url: string) {
  return fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
    headers: { 'User-Agent': 'KoreaExperienceOwnerHealthCheck/1.0' },
  });
}

async function page(url: string) {
  const response = await publicRead(url);
  if (
    response.status !== 200 ||
    !response.headers.get('content-type')?.includes('text/html') ||
    /noindex/i.test(response.headers.get('x-robots-tag') ?? '')
  )
    throw new SocialError('The public page is unavailable.');
  return [...elements(parse(await response.text()))];
}

function git(...args: string[]) {
  return childProcess
    .execFileSync('git', ['--no-optional-locks', ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    .trim();
}

export async function verifyGuide({ guide, photo, posts }: Campaign) {
  const file = '.private/reports/release-latest.json';
  if (!fs.existsSync(file)) throw new SocialError('Missing production release evidence.');
  const release = JSON.parse(fs.readFileSync(file, 'utf8'));
  const route = '/blog/' + guide.slug;
  const checked = release.checks?.some(
    (c: { route: string; status: number; ok: boolean; canonical: boolean }) =>
      c.route === route && c.status === 200 && c.ok === true && c.canonical === true,
  );
  if (
    !checked ||
    release.branch !== 'main' ||
    release.domain !== origin ||
    release.deployment?.provider !== 'Cloudflare Pages' ||
    release.deployment.environment !== 'production' ||
    release.deployment.status !== 'success' ||
    !/^[a-f0-9]{40}$/.test(release.commit) ||
    release.commit !== git('rev-parse', 'HEAD')
  )
    throw new SocialError(
      'Check the production release commit and canonical route for ' + guide.slug + '.',
    );
  if (git('status', '--porcelain', '--untracked-files=all'))
    throw new SocialError('Publish only from a clean, committed checkout.');
  const url = origin + route;
  for (const post of posts) {
    // Check the final destination independently of the link generator, including duplicate fields.
    const expected = `${url}?utm_source=${post.channel}&utm_medium=social&utm_campaign=ke90&utm_content=${posts[0].contentId}`;
    if (
      post.url !== expected ||
      (post.channel !== 'pinterest' && !post.text.split('\n\n').includes(expected))
    )
      throw new SocialError('Check the approved social destination and tracking link.');
  }
  try {
    await assertProductionProof(release.commit, release.deployment.host);
  } catch {
    throw new SocialError('Confirm the production domain serves the reported release.');
  }
  try {
    const nodes = await page(url);
    const canonical = nodes.filter((n) => n.tagName === 'link' && attr(n, 'rel') === 'canonical');
    const heading = nodes.find((n) => n.tagName === 'h1');
    const body = nodes.find(
      (n) => n.tagName === 'article' && attr(n, 'class')?.split(/\s+/).includes('article-body'),
    );
    const hero = nodes.find(
      (n) => n.tagName === 'figure' && attr(n, 'class')?.split(/\s+/).includes('article-cover'),
    );
    if (
      canonical.length !== 1 ||
      attr(canonical[0], 'href') !== url ||
      !nodes.some((n) => n.tagName === 'html' && /^en(-|$)/i.test(attr(n, 'lang') ?? '')) ||
      nodes.some(
        (n) =>
          n.tagName === 'meta' &&
          attr(n, 'name') === 'robots' &&
          /noindex/i.test(attr(n, 'content') ?? ''),
      ) ||
      !heading?.childNodes.some((n) => 'value' in n && n.value.trim() === guide.title) ||
      !nodes.some(
        (n) => n.tagName === 'header' && attr(n, 'data-campaign-id') === posts[0].contentId,
      ) ||
      !body ||
      !elements(body).some((n) =>
        n.childNodes.some((child) => 'value' in child && child.value.trim()),
      ) ||
      !hero ||
      !elements(hero).some((n) => n.tagName === 'img' && attr(n, 'src') === guide.image) ||
      !nodes.some((n) => n.tagName === 'img' && attr(n, 'src') === photo.src)
    )
      throw new SocialError('The public guide or photo does not match.');
    for (const src of new Set([guide.image!, photo.src])) {
      const response = await publicRead(origin + src);
      if (
        response.status !== 200 ||
        !response.headers.get('content-type')?.startsWith('image/') ||
        !fs.readFileSync('public' + src).equals(Buffer.from(await response.arrayBuffer()))
      )
        throw new SocialError('The public image does not match.');
    }
  } catch {
    throw new SocialError(
      'Check the public guide HTML, canonical and photographs for ' + guide.slug + '.',
    );
  }
}

function postPath(channel: Channel, value: string) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return;
  const host = url.hostname.replace(/^www\./, '');
  const path = url.pathname.replace(/\/$/, '');
  if (
    (channel === 'instagram' &&
      host === 'instagram.com' &&
      /^\/(?:[\w.]+\/)?p\/[\w-]+$/.test(path)) ||
    (channel === 'threads' &&
      ['threads.com', 'threads.net'].includes(host) &&
      /^\/@[\w.]+\/post\/[\w-]+$/.test(path)) ||
    (channel === 'pinterest' && host === 'pinterest.com' && /^\/pin\/[\w-]+$/.test(path))
  )
    return path;
}

// A sent status or a login page returning HTTP 200 is insufficient publication evidence.
export async function publicPost(channel: Channel, value?: string) {
  if (!value) return false;
  try {
    const expected = postPath(channel, value);
    if (!expected) return false;
    const publicUrl =
      channel === 'pinterest' ? 'https://www.pinterest.com' + expected + '/' : value;
    const nodes = await page(publicUrl);
    return nodes.some((n) => {
      const link =
        n.tagName === 'link' && attr(n, 'rel') === 'canonical'
          ? attr(n, 'href')
          : n.tagName === 'meta' && attr(n, 'property') === 'og:url'
            ? attr(n, 'content')
            : undefined;
      return link && postPath(channel, link) === expected;
    });
  } catch {
    return false;
  }
}
