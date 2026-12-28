import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const cli = path.resolve('scripts/reporting/growth-dashboard.ts');
const loader = pathToFileURL(createRequire(cli).resolve('tsx')).href;

test('offline dashboard writes private files only and does not echo analytics, labels or malformed input', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'growth-report-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const folder = path.join(cwd, '.private', 'reports');
  const run = () => {
    const result = spawnSync(process.execPath, ['--import', loader, cli], {
      cwd,
      encoding: 'utf8',
      env: { PATH: process.env.PATH, NODE_ENV: 'test' },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.doesNotMatch(result.stdout + result.stderr, /sensitive|673912/);
    assert.deepEqual(fs.readdirSync(cwd), ['.private']);
    const md = fs.readFileSync(path.join(folder, 'growth-90-latest.md'), 'utf8');
    const json = fs.readFileSync(path.join(folder, 'growth-90-latest.json'), 'utf8');
    assert.doesNotMatch(md + json, /sensitive/);
    return { md, report: JSON.parse(json) };
  };
  const offline = run();
  assert.equal(offline.report.combinedKrw.actual, null);
  assert.match(offline.md, /unverified/i);
  assert.match(offline.md, /2027-01-22 to 2027-01-28/);
  assert.match(offline.md, /GA4 totalUsers/);
  assert.match(offline.md, /of 32 .*2026-12-28 to 2027-01-28/);
  assert.match(offline.md, /2027-02-01/);
  assert.match(offline.md, /First confirmed/i);
  assert.match(offline.md, /Peak/i);
  assert.match(offline.md, /Provisional/i);
  assert.match(offline.md, /31 daily intervals/i);
  assert.match(offline.md, /play.*challenge/i);
  assert.doesNotMatch(offline.md, /of 90|March 16|March 10|legacy daily targets/i);
  assert.match(offline.md, /GA4 daily visitors .*1,000,000/);
  assert.match(offline.md, /Seven-day mean .*1,000,000/);
  assert.doesNotMatch(offline.md.split('## ')[0], /AdSense|advertis|KRW|page views|RPM/i);
  assert.doesNotMatch(offline.md, /revenue forecast|100,000,000|60,000,000|40,000,000/);
  const at = new Date().toISOString();
  const file = path.join(folder, 'growth-observations.json');
  fs.writeFileSync(
    file,
    JSON.stringify({
      ga4: {
        observedAt: at,
        hostname: 'koreaexperience.com',
        timeZone: 'Asia/Seoul',
        days: Array.from({ length: 7 }, (_, i) => ({
          date: '2026-01-0' + (i + 1),
          activeUsers: 673912,
        })),
        raw: 'sensitive',
      },
    }),
  );
  const captured = run();
  assert.equal(captured.report.audience.latest, null);
  assert.equal(captured.report.manual.ga4.activeUsersAverage, 673912);
  assert.equal(captured.report.manual.ga4.average, null);
  assert.match(captured.md, /GA4 mean daily page views/);
  assert.doesNotMatch(captured.md, /^false$/m);
  assert.match(captured.md, /673,912/);
  assert.match(captured.md, /2026-01-01/);
  fs.writeFileSync(file, '{sensitive');
  const invalid = run();
  assert.match(invalid.md, /invalid/i);
  assert.equal(invalid.report.audience.actual, null);
  assert.equal(fs.readFileSync(file, 'utf8'), '{sensitive');
});
