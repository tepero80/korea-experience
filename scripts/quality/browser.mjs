import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { publishedChanges, readerCases, readJson } from './selection.mjs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function plannedCases(scope) {
  const tests = 'tests/e2e';
  const specimens = Object.fromEntries(
    fs
      .readdirSync(tests)
      .filter((file) => file.endsWith('.spec.ts'))
      .map((file) => [file, fs.readFileSync(tests + '/' + file, 'utf8')]),
  );
  const audit = readJson('.private/reports/export-links-latest.json');
  if (audit.baseline || audit.blockingErrors.length)
    throw Error('Expected a passing export link audit.');
  return readerCases(scope, {
    catalog: readJson('out/content-catalog.json'),
    links: audit.guideReferrers,
    specimens,
  });
}

export function runBrowser(scope, directory) {
  const env = { ...process.env, KE_QUALITY_STRICT_PREVIEW: '1' };
  delete env.KE_QUALITY_GUIDES;
  delete env.KE_QUALITY_SURFACES;
  delete env.ARCHIVE_REVIEW_SHARD;
  const args = [
    'test',
    '--output=' + directory,
    '--workers=' + (process.env.CI ? '2' : '4'),
    '--reporter=dot',
  ];
  let selected;
  if (scope.mode === 'content' || scope.mode === 'play') {
    if (scope.mode === 'play') {
      selected = { specs: ['play-sprint.spec.ts'] };
    } else {
      selected = plannedCases(scope);
      env.KE_QUALITY_GUIDES = JSON.stringify(selected.guides);
      env.KE_QUALITY_SURFACES = JSON.stringify(selected.surfaces);
      const travelerLibraryCasePrefix = 'visible, accessible, usable page: ';
      args.push('--grep-invert', travelerLibraryCasePrefix);
    }
    for (const name of selected.specs) {
      if (!/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*\.spec\.ts$/.test(name))
        throw Error('Unexpected test filename');
      args.push(name.replaceAll('.', '\\.') + '$');
    }
    console.log('Selected reader checks', JSON.stringify(selected));
  } else {
    env.ARCHIVE_REVIEW_SHARD = 'all';
    const guides = publishedChanges(scope.slugs, readJson('out/content-catalog.json'));
    if (guides.length) env.KE_QUALITY_GUIDES = JSON.stringify(guides);
    selected = { guides, full: true };
  }
  execFileSync(process.execPath, [require.resolve('@playwright/test/cli'), ...args], {
    env,
    stdio: 'inherit',
  });
  return selected;
}
