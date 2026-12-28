import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

export function ciMode(event, manual, mode, trustedBase) {
  if (event === 'workflow_dispatch') return manual === 'performance' ? 'performance' : 'full';
  if (!['push', 'pull_request'].includes(event) || !trustedBase) return 'full';
  return ['docs', 'none', 'content', 'play', 'draft', 'worker', 'social'].includes(mode)
    ? mode
    : 'full';
}

export function verificationSteps(mode, worker) {
  const account = mode === 'full' || mode === 'worker';
  return { worker: account || worker, account };
}

export function publishedChanges(slugs, catalog) {
  const live = new Set(catalog.map((entry) => entry.slug));
  return slugs.filter((slug) => live.has(slug));
}

export function readerCases(scope, { catalog, links, specimens }) {
  if (scope.mode !== 'content' || !links || !scope.slugs.length)
    throw Error('A focused review needs changed guides and the current link audit.');
  const known = new Set(catalog.map((p) => p.slug));
  const guides = [...new Set(scope.slugs)].sort();
  const routes = new Set(guides.map((slug) => '/blog/' + slug));
  const surfaces = new Set();
  for (const slug of guides) {
    if (!/^[a-z0-9-]+$/.test(slug) || !known.has(slug))
      throw Error('Missing published guide for reader review: ' + slug);
    const observed = new Set();
    for (const from of [...(links['/blog/' + slug] ?? [])].sort()) {
      if (!/^\/[a-z0-9/-]*$/.test(from)) throw Error('Invalid referring path');
      if (routes.has(from)) continue;
      const template = from.replace(/\/blog\/(?!category$)[a-z0-9-]+$/, '/blog/:guide');
      if (observed.has(template)) continue;
      observed.add(template);
      surfaces.add(from);
    }
  }
  if (scope.social) surfaces.add('/instagram');

  const specs = new Set(['affected-guides.spec.ts']);
  if (surfaces.size) specs.add('affected-links.spec.ts');
  for (const [file, contents] of Object.entries(specimens)) {
    if (guides.some((slug) => contents.includes(slug))) specs.add(file);
  }
  return { guides, surfaces: [...surfaces].sort(), specs: [...specs].sort() };
}

export function treeDigest(root, names) {
  const hash = createHash('sha256');
  const add = (part) => hash.update(JSON.stringify(part) + '\n');
  function visit(relative) {
    const file = path.join(root, relative);
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!stat) return add([relative, 'missing']);
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(file).sort()) visit(path.join(relative, name));
    } else if (stat.isFile()) {
      add([relative, stat.mode, createHash('sha256').update(fs.readFileSync(file)).digest('hex')]);
    } else throw Error('Cannot verify a special file: ' + relative);
  }
  if (names) [...names].sort().forEach(visit);
  else visit('');
  return hash.digest('hex');
}

export function reusable(previous, stamp) {
  return (
    previous?.ok === true &&
    ['mode', 'base', 'input', 'exportHash', 'evidence'].every((field) => {
      const value = stamp[field];
      return Boolean(value) && value === previous[field];
    })
  );
}
