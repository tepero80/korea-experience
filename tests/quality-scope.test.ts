import assert from 'node:assert/strict';
import childProcess, { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { selectScope } from '../scripts/quality/scope.mjs';
import { selectCI } from '../scripts/quality/ci-scope.mjs';

const post = (text: string, state = "date: '2026-12-17'") => `---\n${state}\n---\n${text}\n`;
const editorial = {
  east: { id: 'guide-east', answer: 'East exit', heroMediaId: 'east-photo' },
  west: { id: 'guide-west', answer: 'West exit' },
};
const catalog = [
  { slug: 'east', id: 'guide-east' },
  { slug: 'west', id: 'guide-west' },
];
const hero = { id: 'east-photo', src: '/images/editorial/east.webp' };
const campaign = { contentId: 'on-foot', slug: 'east', heroMediaId: hero.id };

function fixture(t: TestContext) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'ke-quality-'));
  t.after(() => fs.rmSync(cwd, { force: true, recursive: true }));
  const git = (...args: string[]) =>
    execFileSync(
      'git',
      [
        '-c',
        'core.hooksPath=disabled',
        '-c',
        'commit.gpgsign=false',
        '-c',
        'user.email=test@example.com',
        '-c',
        'user.name=Test',
        ...args,
      ],
      {
        cwd,
        encoding: 'utf8',
      },
    ).trim();
  const write = (name: string, data: unknown) => {
    const file = path.join(cwd, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
  };
  const commit = () => {
    git('add', '.');
    git('commit', '-qm', 'fixture');
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q');
  write('content/posts/east.md', post('East'));
  write('content/deep-dive/west.md', post('West'));
  write('content/posts/night.md', post('Night', 'draft: true'));
  write('data/editorial.json', editorial);
  write('data/media.json', [hero]);
  write('data/places.json', []);
  write('data/experience-media-sources.json', []);
  write('data/card-credits.json', {});
  write('data/social-queue.json', [campaign]);
  write('data/social-history.json', { 'on-foot': 'east' });
  write(
    'data/content-ids.json',
    catalog.map((g) => g.id),
  );
  write('public/content-catalog.json', catalog);
  write('public/search-index.json', catalog);
  write('public/images/editorial/east.webp', 'photo');
  const base = commit();
  const scope = (head?: string) => selectScope({ cwd, base, head });
  return { cwd, base, scope, git, write, commit };
}

test('a draft release includes its campaign, card, generated entries and Worker ID exactly once', (t) => {
  const { base, write, scope, commit } = fixture(t);
  const guide = { slug: 'night', id: 'night-route' };
  write('content/posts/night.md', post('Night'));
  write('data/editorial-research/night.md', 'Checked sources');
  write('data/editorial.json', { ...editorial, night: { id: guide.id, answer: 'Go at dusk' } });
  assert.equal(scope().worker, true);
  write('public/images/cards/night.jpg', 'image');
  write('data/card-credits.json', { night: { src: '/images/cards/night.jpg' } });
  write('data/social-queue.json', [{ contentId: 'dusk', slug: 'night' }, campaign]);
  write('data/social-history.json', { dusk: 'night', 'on-foot': 'east' });
  write('public/content-catalog.json', [guide, ...catalog]);
  write('public/search-index.json', [guide, ...catalog]);
  write(
    'data/content-ids.json',
    [guide, ...catalog].map((g) => g.id),
  );
  const local = scope();
  const head = commit();
  write('components/Share.tsx', 'local change');
  const committed = scope(head);
  assert.deepEqual(committed, { ...local, head });
  assert.equal(committed.base, base);
  assert.equal(committed.mode, 'content');
  assert.deepEqual(committed.slugs, ['night']);
  assert.equal(committed.worker, true);
  assert.equal(committed.social, true);
  assert.equal(scope().mode, 'full');
});

test('a classic edit with docs and a new untracked guide use exact source paths', (t) => {
  const { write, scope, git } = fixture(t);
  assert.equal(scope().mode, 'none');
  write('docs/plans/next steps.md', 'notes');
  assert.equal(scope().mode, 'docs');
  write('content/deep-dive/west.md', post('Edited'));
  git('add', 'content/deep-dive/west.md');
  const edit = scope();
  assert.equal(edit.mode, 'content');
  assert.deepEqual(edit.slugs, ['west']);
  assert.equal(edit.worker, false);
  assert.equal(edit.social, false);
  write('content/posts/east-end.md', post('Another route'));
  const added = scope();
  assert.equal(added.mode, 'content');
  assert.deepEqual(added.slugs, ['east-end', 'west']);
  assert.equal(added.worker, true);
});

test('instructions and isolated account changes do not request a whole-site browser sweep', (t) => {
  const { write, scope } = fixture(t);
  write('AGENTS.md', 'Project instructions');
  write('.agents/skills/korea-content-operations/SKILL.md', 'Editorial checks');
  assert.equal(scope().mode, 'docs');
  write('workers/community/src/messages.ts', 'export const label = "Saved";');
  assert.equal(scope().mode, 'worker');
  assert.equal(scope().worker, true);
  write('lib/i18n.ts', 'export const locales = [];');
  assert.equal(scope().mode, 'full');
});

test('social operations stay isolated until a page or shared campaign definition changes', (t) => {
  const { write, scope } = fixture(t);
  write('docs/operations/SOCIAL_PUBLISHING.md', 'Verify the provider permalink');
  write('scripts/social/verification.ts', 'export function verify() {}');
  write('tests/social-delivery.test.ts', 'export {};');
  assert.equal(scope().mode, 'social');
  assert.equal(scope().social, true);
  write('lib/social-link.ts', 'export const campaign = "test";');
  assert.equal(scope().mode, 'full');
});

test('only additions and edits to the play catalog or its content use the focused suite', (t) => {
  const { cwd, write, scope, commit } = fixture(t);
  write('lib/play/catalog.ts', 'export const entries = [];');
  assert.equal(scope().mode, 'play');
  write('lib/play/content/seoul.ts', 'export const items = [];');
  const base = commit();
  assert.equal(scope(base).mode, 'play');
  write('lib/play/content/seoul.ts', 'export const items = [1];');
  const local = () => selectScope({ cwd, base });
  assert.equal(local().mode, 'play');
  assert.deepEqual(local().slugs, []);
  fs.unlinkSync(path.join(cwd, 'lib/play/catalog.ts'));
  assert.equal(local().mode, 'full');
  write('lib/play/catalog.ts', 'export const entries = [];');
  write('lib/play/engine.ts', 'export const shared = true;');
  assert.equal(local().mode, 'full');
  write('content/posts/east.md', post('Changed guide'));
  assert.deepEqual(local().slugs, ['east']);
});

test('CI keeps guide interactions in a broad run and requires a green push on the exact base', (t) => {
  const { cwd, base, write, commit } = fixture(t);
  const original = childProcess.execFileSync;
  let previous = [{ head_sha: base, event: 'push', conclusion: 'success' }];
  t.mock.method(childProcess, 'execFileSync', (file: string, args: string[], options: object) => {
    if (file === 'gh') return JSON.stringify({ workflow_runs: previous });
    assert.equal(file, 'git');
    return original(file, args, options);
  });
  const select = (sha: string) =>
    selectCI({
      name: 'push',
      event: { before: base },
      head: sha,
      repository: 'example/fixture',
      cwd,
    });
  write('content/posts/east.md', post('A new question.'));
  const revision = commit();
  assert.equal(select(revision).mode, 'content');
  const prior = previous;
  for (const mismatch of [
    [],
    [{ ...prior[0], head_sha: revision }],
    [{ ...prior[0], event: 'workflow_dispatch' }],
    [{ ...prior[0], conclusion: 'cancelled' }],
  ]) {
    previous = mismatch;
    const broad = select(revision);
    assert.equal(broad.mode, 'full');
    assert.deepEqual(broad.guides, ['east']);
  }
  previous = prior;
  write('components/Card.tsx', 'Shared design');
  const mixed = select(commit());
  assert.equal(mixed.mode, 'full');
  assert.deepEqual(mixed.guides, ['east']);
});

test('a plain scalar containing a hash is not a YAML draft flag', (t) => {
  const { write, scope } = fixture(t);
  for (const field of ['draft: true#editor', 'status: draft#editor']) {
    write('content/posts/night.md', post('Visible', "date: '2026-12-17'\n" + field));
    assert.equal(scope().mode, 'content', field);
  }
});

test('an unpublished draft gets source checks until a public consumer also changes', (t) => {
  const { write, scope } = fixture(t);
  write('content/posts/night.md', post('More details', 'draft: true'));
  write('content/posts/next.md', post('Still checking', "status: 'draft'"));
  write('data/editorial-research/next.md', 'Source notes');
  write('data/editorial.json', { ...editorial, next: { id: 'next', heroMediaId: 'next-photo' } });
  write('data/media.json', [hero, { id: 'next-photo', src: '/images/editorial/next.webp' }]);
  write('public/images/editorial/next.webp', 'new photo');
  const draft = scope();
  assert.equal(draft.mode, 'draft');
  assert.deepEqual(draft.slugs, []);
  assert.equal(draft.worker, false);
  write('content/posts/east.md', post('Revision'));
  assert.equal(scope().mode, 'full');
  assert.deepEqual(scope().slugs, ['east']);
});

test('only semantically changed answers count, including alongside a shared change', (t) => {
  const { write, scope } = fixture(t);
  write('data/editorial.json', {
    west: { answer: 'West exit', id: 'guide-west' },
    east: { ...editorial.east, answer: 'Use exit 3' },
  });
  assert.equal(scope().mode, 'content');
  assert.deepEqual(scope().slugs, ['east']);
  assert.equal(scope().social, true);
  write('app/layout.tsx', 'shared');
  assert.equal(scope().mode, 'full');
  assert.deepEqual(scope().slugs, ['east']);
});

test('preview fingerprint churn does not select unchanged guides for reader and release checks', (t) => {
  const { cwd, write, commit } = fixture(t);
  const east = {
    src: '/images/cards/east.jpg',
    sourceImage: hero.src,
    credit: { author: 'First author' },
    adaptation: 'Crop',
    fingerprint: '1'.repeat(64),
  };
  const west = {
    src: '/images/cards/west.jpg',
    adaptation: 'Text only',
    fingerprint: '2'.repeat(64),
  };
  write('data/card-credits.json', { east, west });
  write('public' + east.src, 'approved image');
  write('public' + west.src, 'approved artwork');
  const base = commit();
  const scope = (head?: string) => selectScope({ cwd, base, head });
  const next = {
    east: { ...east, fingerprint: '3'.repeat(64) },
    west: { ...west, fingerprint: '4'.repeat(64) },
  };
  write('data/card-credits.json', next);
  write('scripts/generate-cards.ts', 'new shared template');
  assert.equal(scope().mode, 'full');
  assert.deepEqual(scope().slugs, []);
  const head = commit();
  write('public' + west.src, 'revised artwork');
  assert.deepEqual(scope(head).slugs, []);
  assert.deepEqual(scope().slugs, ['west']);
  assert.deepEqual(scope(commit()).slugs, ['west']);
  write('public' + west.src, 'approved artwork');
  for (const change of [
    { credit: { author: 'Second author' } },
    { adaptation: 'Resize' },
    { sourceImage: '/images/editorial/other.webp' },
    { fingerprint: '' },
  ]) {
    write('data/card-credits.json', { ...next, east: { ...next.east, ...change } });
    assert.deepEqual(scope().slugs, ['east']);
  }
  write('data/card-credits.json', next);
  fs.unlinkSync(path.join(cwd, 'public' + east.src));
  assert.equal(scope().mode, 'full');
  assert.deepEqual(scope().slugs, ['east']);
  write('public' + east.src, 'approved image');
  write('content/deep-dive/west.md', post('Updated guide'));
  assert.deepEqual(scope().slugs, ['west']);
});

test('a fingerprint cannot hide a card missing in both revisions or an unknown owner', (t) => {
  const { cwd, write, commit } = fixture(t);
  const east = { src: '/images/cards/east.jpg', fingerprint: '1'.repeat(64) };
  const unknown = { src: '/images/cards/unknown.jpg', fingerprint: '2'.repeat(64) };
  write('data/card-credits.json', { east, unknown });
  write('public' + unknown.src, 'unknown preview');
  const base = commit();
  write('content/deep-dive/west.md', post('Updated guide'));
  write('data/card-credits.json', { east: { ...east, fingerprint: '3'.repeat(64) }, unknown });
  const missing = selectScope({ cwd, base });
  assert.equal(missing.mode, 'full');
  assert.deepEqual(missing.slugs, ['east', 'west']);
  write('data/card-credits.json', { east, unknown: { ...unknown, fingerprint: '4'.repeat(64) } });
  assert.equal(selectScope({ cwd, base }).mode, 'full');
});

test('a new campaign alone selects its guide, and cannot silently switch an existing target', (t) => {
  const { write, scope } = fixture(t);
  write('data/social-queue.json', [{ contentId: 'last-stop', slug: 'west' }, campaign]);
  write('data/social-history.json', { 'on-foot': 'east', 'last-stop': 'west' });
  assert.equal(scope().mode, 'content');
  assert.deepEqual(scope().slugs, ['west']);
  assert.equal(scope().social, true);
  write('data/social-history.json', { 'on-foot': 'east' });
  write('data/social-queue.json', [{ ...campaign, slug: 'west' }]);
  assert.equal(scope().mode, 'full');
  assert.deepEqual(scope().slugs, ['east', 'west']);
});

test('new registered body and responsive images belong to their guide until shared', (t) => {
  const { write, scope, commit } = fixture(t);
  const photo = {
    id: 'station-sign',
    src: '/images/editorial/sign.webp',
    srcSet: '/images/editorial/sign-small.webp 640w, /images/editorial/sign.webp 1280w',
  };
  write('data/media.json', [hero, photo]);
  write('data/experience-media-sources.json', [{ id: photo.id, author: 'Photographer' }]);
  write('public/images/editorial/sign-small.webp', 'small');
  write('public/images/editorial/sign.webp', 'large');
  write('content/deep-dive/west.md', post('<GuidePhoto id="station-sign" />'));
  write('data/editorial.json', {
    ...editorial,
    west: { ...editorial.west, placeIds: ['platform'] },
  });
  write('data/places.json', [{ id: 'platform', name: 'Platform' }]);
  assert.equal(scope().mode, 'content');
  assert.deepEqual(scope(commit()).slugs, ['west']);
  write('content/posts/east.md', post('<GuidePhoto id="station-sign" />'));
  assert.equal(scope().mode, 'full');
  assert.deepEqual(scope().slugs, ['east', 'west']);
});

test('a registered asset alone selects its exact consumer unless a shared surface uses it', (t) => {
  const { write, scope, commit, cwd } = fixture(t);
  write('public/images/editorial/east.webp', 'corrected photo');
  const asset = scope();
  assert.equal(asset.mode, 'content');
  assert.deepEqual(asset.slugs, ['east']);
  write('lib/home.ts', "export const feature = 'east-photo';");
  const head = commit();
  write('public/images/editorial/east.webp', 'second crop');
  const shared = selectScope({ cwd, base: head });
  assert.equal(shared.mode, 'full');
  assert.deepEqual(shared.slugs, ['east']);
});

test('a guide edit cannot conceal unrelated registry drift or an unknown image', (t) => {
  const { write, scope } = fixture(t);
  write('public/search-index.json', [{ ...catalog[0], content: 'drift' }, catalog[1]]);
  assert.equal(scope().mode, 'full');
  write('content/deep-dive/west.md', post('Edit'));
  assert.equal(scope().mode, 'full');
  write('public/search-index.json', catalog);
  write('data/editorial.json', { west: editorial.west });
  assert.equal(scope().mode, 'full');
  assert.deepEqual(scope().slugs, ['east', 'west']);
  write('data/editorial.json', '{');
  assert.equal(scope().mode, 'full');
  write('data/editorial.json', editorial);
  write('public/images/editorial/missing.webp', 'not registered');
  assert.equal(scope().mode, 'full');
});

test('a rename, a removed route or a draft replacing a published guide cannot narrow', (t) => {
  const { git, write, scope } = fixture(t);
  write('content/posts/east.md', post('Withheld', 'status: draft'));
  assert.equal(scope().mode, 'full');
  git('mv', 'content/posts/east.md', 'content/posts/new-name.md');
  const renamed = scope();
  assert.equal(renamed.mode, 'full');
  assert.deepEqual(renamed.files, ['content/posts/east.md', 'content/posts/new-name.md']);
  git('rm', '-qf', 'content/posts/new-name.md');
  assert.equal(scope().mode, 'full');
});

test('a verified comparison spans cancelled changes and rejects absent or non-ancestor bases', (t) => {
  const { base, write, commit, cwd, scope, git } = fixture(t);
  write('components/Share.tsx', 'changed in cancelled push');
  const cancelled = commit();
  write('docs/review.md', 'follow-up');
  const head = commit();
  assert.equal(selectScope({ cwd, base: cancelled, head }).mode, 'docs');
  assert.equal(scope(head).mode, 'full');
  git('commit', '--allow-empty', '-qm', 'future commit, identical files');
  assert.equal(selectScope({ cwd, base: git('rev-parse', 'HEAD'), head }).mode, 'full');
  for (const bad of ['', 'HEAD', '0'.repeat(40), 'e'.repeat(40), head])
    assert.equal(selectScope({ cwd, base: bad, head: base }).mode, 'full');
});

test('partial checkouts cannot hide an unverified shared change behind documentation', (t) => {
  const { git, write, scope } = fixture(t);
  git('update-index', '--skip-worktree', 'content/posts/east.md');
  write('content/posts/east.md', post('Unseen local edit'));
  write('docs/review.md', 'Notes');
  assert.equal(scope().mode, 'full');
});
