import childProcess from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';

const article = /^content\/(?:posts|deep-dive)\/([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
const draftFlag =
  /^(?:draft:[ \t]+true|status:[ \t]+(?:draft|'draft'|"draft"))(?:[ \t]+#.*)?[ \t]*\r?$/m;
const docs = /^(?:README|AGENTS|docs\/[^\r\n]+|\.agents\/skills\/[^/]+\/SKILL)\.md$/;
const playCatalog = /^lib\/play\/(?:catalog|content\/[a-z0-9-]+)\.ts$/;
const socialTool =
  /^(?:scripts\/social\/(?:verification|delivery|buffer|campaign|card|cli)\.ts|tests\/social(?:-delivery|-queue)?\.test\.ts)$/;
const catalog = 'public/content-catalog.json';
const search = 'public/search-index.json';
const ids = 'data/content-ids.json';
const editorial = 'data/editorial.json';
const cards = 'data/card-credits.json';
const queue = 'data/social-queue.json';
const history = 'data/social-history.json';
const media = 'data/media.json';
const sources = 'data/experience-media-sources.json';
const places = 'data/places.json';
const registries = new Set([
  catalog,
  search,
  ids,
  editorial,
  cards,
  queue,
  history,
  media,
  sources,
  places,
]);

function nulFields(output) {
  const fields = output.split('\0');
  if (fields.pop() !== '') throw Error('Truncated Git output');
  return fields;
}

function changedFiles(git, cwd, base, head) {
  // Disabling rename detection exposes both paths, including moves into the docs tree.
  const fields = nulFields(
    git('diff', '--no-renames', '--raw', '-z', base, ...(head ? [head] : []), '--'),
  );
  const changed = new Map();
  for (let i = 0; i < fields.length; i += 2) {
    const [, mode, , , status] = fields[i].split(' ');
    if (!fields[i + 1] || !status) throw Error('Invalid Git change');
    changed.set(fields[i + 1], /^100(644|755)$/.test(mode) ? status : 'unsafe');
  }
  if (!head) {
    // Skip-worktree, assume-unchanged and unresolved entries can hide local inputs from diff.
    if (nulFields(git('ls-files', '-v', '-z')).some((file) => !file.startsWith('H ')))
      throw Error('Incomplete working tree');
    for (const file of nulFields(git('ls-files', '--others', '--exclude-standard', '-z'))) {
      if (changed.has(file)) throw Error('Ambiguous staged removal');
      changed.set(file, fs.lstatSync(path.join(cwd, file)).isFile() ? 'A' : 'unsafe');
    }
  }
  return changed;
}

function keyed(data, key) {
  if (!data || typeof data !== 'object' || Array.isArray(data) !== Boolean(key))
    throw Error('Unexpected registry shape');
  const rows = key ? data.map((item) => [item[key], item]) : Object.entries(data);
  const map = new Map(rows);
  if (map.size !== rows.length || rows.some(([id]) => !id || typeof id !== 'string'))
    throw Error('Ambiguous registry key');
  return map;
}

function imagePaths(row) {
  return [row.src, ...(row.srcSet?.split(',').map((part) => part.trim().split(/\s+/)[0]) ?? [])];
}

function previewAssets(git, base) {
  const tree = git('ls-tree', '-rz', base, '--', 'public/images/cards', 'public/images/editorial');
  return new Set(
    nulFields(tree)
      .filter((entry) => /^100(?:644|755) blob /.test(entry))
      .map((entry) => entry.slice(entry.indexOf('\t') + 1)),
  );
}

function fingerprintOnly(prior, row) {
  const valid = (value) => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
  return (
    valid(prior?.fingerprint) &&
    valid(row.fingerprint) &&
    isDeepStrictEqual({ ...prior, fingerprint: row.fingerprint }, row)
  );
}

function imageReferences(git, head, row) {
  const terms = ['"' + row.id + '"', "'" + row.id + "'", ...imagePaths(row)];
  try {
    const output = git(
      'grep',
      '-z',
      '-l',
      '-F',
      ...terms.flatMap((s) => ['-e', s]),
      head ?? '--untracked',
      '--',
      'content',
      'app',
      'components',
      'lib',
      'data/destination-guide-photos.json',
    );
    return nulFields(output).map((file) => (head ? file.slice(head.length + 1) : file));
  } catch (error) {
    if (error.status === 1 && !error.stderr) return [];
    throw error;
  }
}

/**
 * The caller supplies a verified ancestor. Omit head to include staged, unstaged and new files.
 * @param {{ base: string, head?: string, cwd?: string }} input
 * @returns {{ mode: 'none'|'docs'|'draft'|'content'|'play'|'worker'|'social'|'full', base: string, head: string, files: string[], slugs: string[], worker: boolean, social: boolean, reason: string, comparisonFailed?: boolean }}
 */
export function selectScope({ base, head, cwd = process.cwd() }) {
  const git = (...args) =>
    childProcess.execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 32 * 1024 * 1024,
      env: { ...process.env, GIT_NO_LAZY_FETCH: '1' },
    });
  const slugs = new Set();
  let revision = head ?? '',
    files = [],
    worker = false,
    social = false,
    broad = '';
  const result = (mode, reason) => ({
    mode,
    base: base ?? '',
    head: revision,
    files,
    slugs: [...slugs].sort(),
    worker,
    social,
    reason,
  });
  const full = (reason) => {
    broad ||= reason;
  };
  let failure = 'Missing or unreliable Git comparison';
  try {
    if (head === undefined) revision = git('rev-parse', 'HEAD').trim();
    if (![base, revision].every((sha) => /^[0-9a-f]{40}$/.test(sha)))
      throw Error('Expected commit IDs');
    git('merge-base', '--is-ancestor', base, revision);
    const changes = changedFiles(git, cwd, base, head);
    files = [...changes.keys()].sort();
    if (!files.length) return result('none', 'No changes since the verified base');
    if (files.every((f) => playCatalog.test(f) && ['A', 'M'].includes(changes.get(f))))
      return result('play', 'Only the play catalog or challenge content changed');
    if (
      files.some((f) => socialTool.test(f)) &&
      files.every(
        (f) => ['A', 'M'].includes(changes.get(f)) && (docs.test(f) || socialTool.test(f)),
      )
    ) {
      social = true;
      return result('social', 'Only the offline publishing tools or their tests changed');
    }
    worker = files.some((file) => file === ids || file.startsWith('workers/'));
    if (
      worker &&
      files.every(
        (f) =>
          ['A', 'M'].includes(changes.get(f)) &&
          (docs.test(f) ||
            /^workers\/community\/(?:src|tests)\/[^\r\n]+\.(?:ts|tsx|mjs|css)$/.test(f)),
      )
    )
      return result('worker', 'Only the separate account service or its tests changed');
    social = changes.has(queue) || changes.has(history);
    const guides = new Set(),
      drafts = new Set(),
      photos = [];
    const read = (file, rev = head) =>
      rev ? git('show', rev + ':' + file) : fs.readFileSync(path.join(cwd, file), 'utf8');
    for (const file of files) {
      if (!['A', 'M'].includes(changes.get(file))) {
        full('Removed, moved or unsafe path: ' + file);
        continue;
      }
      if (docs.test(file) || registries.has(file)) continue;
      const slug = article.exec(file)?.[1];
      const owned =
        /^(?:data\/editorial-research\/([a-z0-9-]+)\.md|public\/images\/cards\/([a-z0-9-]+)\.jpg)$/.exec(
          file,
        );
      if (slug) {
        const page = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n([\s\S]*)$/.exec(read(file));
        if (!page?.[2].trim() || guides.has(slug) || drafts.has(slug))
          full('Ambiguous source: ' + file);
        else if (draftFlag.test(page[1])) drafts.add(slug);
        else guides.add(slug);
      } else if (owned) slugs.add(owned[1] || owned[2]);
      else if (/^public\/images\/editorial\/[a-z0-9-]+\.(?:webp|jpe?g|png)$/.test(file))
        photos.push(file.slice('public'.length));
      else full('Shared or unknown path: ' + file);
    }
    if (!broad && files.every((file) => docs.test(file)))
      return result('docs', 'Documentation only');

    failure = 'Unreadable or ambiguous guide data';
    const json = (file, rev) => JSON.parse(read(file, rev));
    const current = keyed(json(catalog), 'slug');
    const previous = changes.has(catalog) ? keyed(json(catalog, base), 'slug') : current;

    function delta(file, key, after, original) {
      if (!changes.has(file)) return [];
      const before = original ?? keyed(json(file, base), key);
      const next = after ?? keyed(json(file), key);
      for (const id of before.keys()) {
        if (next.has(id)) continue;
        if (file === editorial || file === cards) slugs.add(id);
        if (file === queue) slugs.add(before.get(id).slug);
        full('Record removed from ' + file);
      }
      return [...next]
        .filter(([id, row]) => !isDeepStrictEqual(before.get(id), row))
        .map(([id, row]) => [id, row, before.get(id)]);
    }

    for (const slug of drafts)
      if (previous.has(slug) || current.has(slug)) full('Public guide became a draft: ' + slug);
    for (const slug of guides) {
      if (!previous.has(slug)) worker = true;
      slugs.add(slug);
    }
    const ownersChanged =
      photos.length || changes.has(media) || changes.has(sources) || changes.has(places);
    const entriesBySlug = changes.has(editorial) || ownersChanged ? keyed(json(editorial)) : null;
    for (const [slug, row] of delta(editorial, undefined, entriesBySlug)) {
      if (previous.has(slug) && previous.get(slug).id !== row.id) {
        worker = true;
        full('Stable guide ID changed');
      }
      if (current.has(slug)) guides.add(slug);
      slugs.add(slug);
    }
    let baselineAssets;
    for (const [slug, row, prior] of delta(cards)) {
      if (row.src !== '/images/cards/' + slug + '.jpg') full('Non-guide preview: ' + slug);
      else if (previous.has(slug) && current.has(slug) && fingerprintOnly(prior, row)) {
        // A template edit can change every fingerprint. The raw diff covers bytes and removals.
        baselineAssets ??= previewAssets(git, base);
        const files = ['public' + row.src];
        if ('sourceImage' in row) files.push('public' + row.sourceImage);
        if (files.some((file) => !baselineAssets.has(file))) full('Missing preview asset: ' + slug);
        else if (files.every((file) => !changes.has(file))) continue;
      }
      slugs.add(slug);
    }
    const campaigns = keyed(json(queue), 'contentId');
    for (const [, row, prior] of delta(queue, 'contentId', campaigns)) {
      if (prior && prior.slug !== row.slug) {
        slugs.add(prior.slug);
        full('Campaign target changed');
      }
      slugs.add(row.slug);
    }
    for (const [id, slug, prior] of delta(history)) {
      if (prior || campaigns.get(id)?.slug !== slug) full('Unmatched campaign history');
      slugs.add(slug);
    }

    if (ownersChanged) {
      const entries = [...entriesBySlug];
      const assets = keyed(json(media), 'id');
      const affected = new Set(delta(sources, 'id').map(([id]) => id));
      for (const [id, row, prior] of delta(media, 'id', assets)) {
        if (prior && prior.src !== row.src) full('Image source moved: ' + id);
        affected.add(id);
      }
      if (photos.length) {
        const byPath = new Map(photos.map((src) => [src, new Set()]));
        for (const row of assets.values())
          for (const src of imagePaths(row)) byPath.get(src)?.add(row.id);
        for (const [src, matches] of byPath) {
          if (matches.size !== 1) full('Shared or unregistered image: ' + src);
          for (const id of matches) affected.add(id);
        }
      }
      const addOwners = (id, owners) => {
        if (owners.size !== 1) full('Shared or unowned record: ' + id);
        for (const slug of owners) slugs.add(slug);
      };
      for (const [id] of delta(places, 'id'))
        addOwners(
          id,
          new Set(entries.filter(([, e]) => e.placeIds?.includes(id)).map(([slug]) => slug)),
        );
      for (const id of affected) {
        const row = assets.get(id);
        if (!row) {
          full('Unregistered source: ' + id);
          continue;
        }
        const owners = new Set();
        for (const [slug, e] of entries)
          if (e.heroMediaId === id || e.gallery?.some((p) => p.src === row.src)) owners.add(slug);
        for (const entry of campaigns.values())
          if (entry.photoMediaId === id || entry.heroMediaId === id) owners.add(entry.slug);
        for (const file of imageReferences(git, head, row)) {
          const slug = article.exec(file)?.[1];
          if (slug) owners.add(slug);
          else full('Shared image reference: ' + file);
        }
        addOwners(id, owners);
      }
    }
    for (const [slug, row, prior] of delta(catalog, 'slug', current, previous)) {
      if (!prior) worker = true;
      if (!guides.has(slug) || (prior && prior.id !== row.id))
        full('Unexpected public catalog change');
    }
    for (const [slug] of delta(search, 'slug'))
      if (!guides.has(slug)) full('Unexpected search index change');
    if (
      changes.has(ids) &&
      !isDeepStrictEqual(
        json(ids),
        [...current.values()].map((g) => g.id),
      )
    )
      full('Worker IDs do not match the public catalog');
    for (const slug of drafts) slugs.delete(slug);
    for (const slug of slugs) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || (!current.has(slug) && !guides.has(slug))) {
        slugs.delete(slug);
        full('Unrecognized guide identity');
      }
    }
    social ||= [...campaigns.values()].some((entry) => slugs.has(entry.slug));
    if (drafts.size && !broad) {
      if (
        !slugs.size &&
        !worker &&
        !social &&
        ![catalog, search, cards].some((file) => changes.has(file))
      )
        return result('draft', 'Only unpublished draft material changed');
      full('Draft and public changes mixed');
    }
    if (!slugs.size) full('No isolated public guide identified');
    if (broad) return result('full', broad);
    return result('content', 'Isolated guide, media or campaign changes');
  } catch {
    worker = true;
    social = true;
    return { ...result('full', broad || failure), comparisonFailed: true };
  }
}
