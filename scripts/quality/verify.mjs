import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { selectScope } from './scope.mjs';
import { readJson, reusable, treeDigest, verificationSteps } from './selection.mjs';
import { runBrowser } from './browser.mjs';

const report = '.private/reports/quality-latest.json';
const evidence = 'test-results/quality';
function optionalReceipt(file) {
  try {
    return readJson(file);
  } catch {
    return undefined;
  }
}
const git = (...args) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
const generated =
  /^(?:data\/content-ids\.json|public\/(?:_redirects|content-catalog\.json|search-index(?:-[a-z-]+)?\.json))$/;
const tracked = () =>
  git('ls-files', '-z', '--cached', '--others', '--exclude-standard')
    .split('\0')
    .filter((file) => file && fs.existsSync(file));

function releaseBase() {
  const r = optionalReceipt('.private/reports/release-latest.json');
  return r?.domain === 'https://koreaexperience.com' &&
    r.branch === 'main' &&
    r.deployment?.status === 'success' &&
    Array.isArray(r.checks) &&
    r.checks.length &&
    r.checks.every((c) => c?.ok === true)
    ? r.commit
    : '';
}

function readArgs() {
  const options = { full: false, plan: false, fresh: false, base: '' };
  const input = process.argv.slice(2);
  while (input.length) {
    const flag = input.shift();
    if (flag === '--base') {
      const ref = input.shift();
      if (!ref || ref.startsWith('-')) throw Error('Use --base with a Git revision.');
      options.base = git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').trim();
    } else if (flag === '--full') options.full = true;
    else if (flag === '--plan') options.plan = true;
    else if (flag === '--fresh') options.fresh = true;
    else throw Error('Use --plan, --fresh, --full or --base <revision>.');
  }
  return options;
}

function inputHash(files) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const runtime = [
    process.version,
    process.platform,
    process.arch,
    chromium.executablePath(),
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date()),
    process.env.NODE_ENV,
    process.env.TZ,
    process.env.LANG,
    Object.entries(process.env)
      .filter(([name]) => name.startsWith('NEXT_PUBLIC_'))
      .sort(),
  ];
  const auxiliary = [
    'node_modules/.package-lock.json',
    'workers/community/node_modules/.package-lock.json',
    '.env',
    '.env.local',
    '.env.production',
    '.env.production.local',
  ];
  return createHash('sha256')
    .update(JSON.stringify(runtime))
    .update(treeDigest('.', [...files, ...auxiliary]))
    .digest('hex');
}

function sourceStamp() {
  const files = tracked();
  const authored = inputHash(files.filter((file) => !generated.test(file)));
  const output = treeDigest(
    '.',
    files.filter((file) => generated.test(file)),
  );
  return { authored, input: authored + ':' + output };
}

function currentStamp(scope, input) {
  return {
    base: scope.base,
    mode: scope.mode,
    input,
    get exportHash() {
      return treeDigest('.', [
        'out',
        '.private/reports/export-budget.json',
        '.private/reports/export-links-latest.json',
      ]);
    },
    get evidence() {
      return treeDigest(evidence);
    },
  };
}

function main() {
  const options = readArgs();
  const base = options.base || releaseBase();
  const proposed = () => {
    const scope = selectScope({ base });
    if (options.full) return { ...scope, mode: 'full', reason: 'Explicit complete review' };
    return scope;
  };
  let scope = proposed();
  console.log(
    JSON.stringify(options.plan ? scope : { ...scope, files: scope.files.length }, null, 2),
  );
  if (
    process.env.KE_EXPECTED_SCOPE &&
    (process.env.KE_EXPECTED_SCOPE !== scope.mode || options.plan)
  )
    throw Error('The checkout changed after CI selected the scope.');
  if (options.plan || scope.mode === 'none' || scope.mode === 'docs') return;
  if (process.env.KE_LOCALIZATION_PREVIEW === '1')
    throw Error('Verify a production export outside localization preview.');

  const steps = {};
  function step(name, run) {
    const start = performance.now();
    const value = run();
    steps[name] = Math.round(performance.now() - start);
    console.log(name + ' completed in ' + (steps[name] / 1000).toFixed(1) + 's');
    return value;
  }
  const npm = (...args) =>
    execFileSync(process.execPath, [process.env.npm_execpath, ...args], { stdio: 'inherit' });
  if (scope.mode === 'social') {
    step('social', () => npm('run', 'test:social'));
    return;
  }
  function serviceChecks() {
    const checks = verificationSteps(scope.mode, scope.worker);
    if (checks.worker) step('worker', () => npm('run', 'check:community'));
    if (checks.account)
      step('account', () => npm('--prefix', 'workers/community', 'run', 'test:account'));
  }
  if (scope.mode === 'worker') {
    serviceChecks();
    console.log('Verify the deployed Worker separately in staging and production.');
    return;
  }
  if (scope.mode === 'draft') {
    const matter = createRequire(import.meta.url)('gray-matter');
    for (const file of scope.files.filter((f) =>
      /^content\/(?:posts|deep-dive)\/.*\.md$/.test(f),
    )) {
      const { data } = matter(fs.readFileSync(file, 'utf8'));
      if (data.draft !== true && data.status !== 'draft')
        throw Error('Publication parser disagrees with the draft flag: ' + file);
    }
    step('source', () => npm('run', 'check'));
    console.log('Unpublished draft only. No public browser or deployment verification recorded.');
    return;
  }
  const cacheable =
    !process.env.CI &&
    !process.env.COMMUNITY_REVIEW_BASE_URL &&
    !process.env.CF_PAGES &&
    !options.full &&
    !scope.comparisonFailed;
  const before = sourceStamp();
  if (cacheable && !options.fresh) {
    const previous = optionalReceipt(report);
    if (reusable(previous, currentStamp(scope, before.input))) {
      console.log(
        'Unchanged verified input, export and screenshots. Reusing local result from ' +
          previous.at +
          '.',
      );
      return;
    }
  }
  step('build', () => npm('run', 'build'));
  if (process.env.CI && git('status', '--porcelain', '--untracked-files=all').trim())
    throw Error(
      'Generated files differ from the candidate. Build and commit them before publishing.',
    );
  scope = proposed();
  if (process.env.KE_EXPECTED_SCOPE && scope.mode !== process.env.KE_EXPECTED_SCOPE)
    throw Error('The generated files changed the verification scope.');
  if (!['full', 'content', 'play'].includes(scope.mode))
    throw Error('Selection changed while preparing export. Check the new diff.');
  const candidate = sourceStamp();
  if (candidate.authored !== before.authored)
    throw Error('Source changed while building. Check the current files.');
  serviceChecks();
  const selected = step('browser', () => runBrowser(scope, evidence));
  const stamp = currentStamp(scope, sourceStamp().input);
  if (candidate.input !== stamp.input)
    throw Error('Inputs changed during verification. Run against the current files.');
  const result = { ...stamp, scope, selected, steps, ok: true, at: new Date().toISOString() };
  fs.mkdirSync('.private/reports', { recursive: true, mode: 0o700 });
  const temp = report + '.' + process.pid;
  fs.writeFileSync(temp, JSON.stringify(result, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
  fs.renameSync(temp, report);
  console.log(
    'Review the screenshots in ' + evidence + ' and the verification record in ' + report,
  );
}
main();
