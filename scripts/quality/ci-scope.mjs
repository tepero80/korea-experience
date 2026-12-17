import childProcess from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { selectScope } from './scope.mjs';
import { ciMode, publishedChanges, readJson } from './selection.mjs';

export function selectCI({ name, event, head, repository, cwd = process.cwd() }) {
  const base = name === 'push' ? event.before : event.pull_request?.base?.sha;
  const broad = {
    mode: ciMode(name, event.inputs?.review_type, 'full', false),
    base: '',
    worker: true,
    guides: [],
    reason: 'Manual run or no usable comparison',
  };
  if (![base, head].every((s) => /^[a-f0-9]{40}$/.test(s) && !/^0+$/.test(s))) return broad;
  const run = (program, args) =>
    childProcess.execFileSync(program, args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 45000,
    });
  let trusted = false;
  try {
    const api =
      'repos/' +
      repository +
      '/actions/workflows/traveler-quality.yml/runs?event=push&status=success&head_sha=' +
      base;
    const prior = JSON.parse(run('gh', ['api', api]));
    trusted = prior.workflow_runs.some(
      (r) => r.head_sha === base && r.event === 'push' && r.conclusion === 'success',
    );
  } catch {
    trusted = false;
  }
  try {
    run('git', ['merge-base', '--is-ancestor', base, head]);
  } catch {
    try {
      run('git', ['fetch', '--no-tags', '--deepen=64', 'origin', head]);
    } catch {
      return broad;
    }
  }
  const scope = selectScope({ base, head, cwd });
  if (scope.comparisonFailed) return broad;
  const mode = ciMode(name, event.inputs?.review_type, scope.mode, trusted);
  const guides = scope.slugs.length
    ? publishedChanges(scope.slugs, readJson(path.join(cwd, 'public/content-catalog.json')))
    : [];
  return {
    mode,
    base,
    worker: scope.worker,
    guides,
    reason: trusted
      ? scope.reason
      : 'No successful push check on the base. Keep changed guide checks within full review.',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = selectCI({
    name: process.env.GITHUB_EVENT_NAME,
    event: readJson(process.env.GITHUB_EVENT_PATH),
    head: process.env.GITHUB_SHA,
    repository: process.env.GITHUB_REPOSITORY,
  });
  console.log(JSON.stringify(result));
  const { mode, base, worker, guides } = result;
  fs.appendFileSync(
    process.env.GITHUB_OUTPUT,
    [
      'mode=' + mode,
      'base=' + base,
      'worker=' + worker,
      'guides=' + (guides.length ? JSON.stringify(guides) : ''),
      '',
    ].join('\n'),
  );
}
