import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { SITE_CONFIG } from '../../lib/constants';

const file = '/release-proof.txt';

export function productionProof(commit: string, host: string) {
  if (!/^[a-f0-9]{40}$/.test(commit) || !/^[a-f0-9]{8}\.korea-experience\.pages\.dev$/.test(host))
    throw Error('Expected a Korea Experience production deployment and revision.');
  return createHash('sha256')
    .update([SITE_CONFIG.url, 'main', commit, host].join('\n'))
    .digest('hex');
}

export function buildProof(env: Readonly<Record<string, string | undefined>>) {
  if (env.CF_PAGES !== '1' || env.CF_PAGES_BRANCH !== 'main') return null;
  const url = new URL(env.CF_PAGES_URL ?? '');
  if (
    url.origin !== 'https://' + url.hostname ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  )
    throw Error('Unexpected Cloudflare deployment address.');
  return productionProof(env.CF_PAGES_COMMIT_SHA ?? '', url.hostname);
}

export async function assertProductionProof(commit: string, host: string) {
  const expected = productionProof(commit, host);
  const response = await fetch(SITE_CONFIG.url + file, {
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
    headers: { 'User-Agent': 'KoreaExperienceOwnerHealthCheck/1.0' },
  });
  if (response.status !== 200 || (await response.text()).trim() !== expected)
    throw Error('Production domain is not serving this Cloudflare Pages deployment.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const proof = buildProof(process.env);
  fs.writeFileSync('out' + file, (proof ?? 'not-production') + '\n', { flag: 'wx' });
}
