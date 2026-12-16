import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('renaming a draft and publishing a noindex article cannot evade the daily limit', async (t) => {
  const previous = process.cwd();
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'ke-cadence-'));
  t.after(() => {
    process.chdir(previous);
    fs.rmSync(cwd, { force: true, recursive: true });
  });
  process.chdir(cwd);
  const one = 'content/posts/chuncheon-station-to-soyanggang-skywalk.md';
  const two = 'content/posts/gwangju-national-museum-children-visit.md';
  fs.mkdirSync('content/posts', { recursive: true });
  fs.mkdirSync('.private/reports', { recursive: true });
  for (const file of [one, two])
    fs.writeFileSync(
      file,
      "---\ntitle: Checked\ndate: '2026-12-17'\nnoindex: " +
        String(file === two) +
        '\n---\nPublished guide.',
    );
  fs.writeFileSync(
    '.private/reports/release-latest.json',
    JSON.stringify({
      commit: 'b'.repeat(40),
      domain: 'https://koreaexperience.com',
      branch: 'main',
    }),
  );
  const { release } = await import('../scripts/growth/release');
  t.mock.method(childProcess, 'execFileSync', (command: string, args: string[]) => {
    assert.equal(command, 'git');
    switch (args[0]) {
      case 'rev-parse':
        return 'c'.repeat(40);
      case 'status':
      case 'merge-base':
        return '';
      case 'diff':
        return args.includes('--no-renames') ? one + '\n' + two : two;
      case 'ls-tree':
        return 'content/posts/renamed-draft.md';
      default:
        assert.fail('Unexpected release command');
    }
  });
  await assert.rejects(release('preflight'), /Only one new English guide/);
  assert.equal(fs.existsSync('.private/reports/growth-releases.json'), false);
});
