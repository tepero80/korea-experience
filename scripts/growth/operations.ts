import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { fileWarning, fileBlock } from '../export-limits.mjs';
import calendar from '../../data/growth-calendar.json';
import { periodStart, periodEnd } from '../reporting/growth-90';
import { localDate, analyticsZone, shiftDate } from '../reporting/growth-goals';
import { writeGrowthDashboard } from '../reporting/growth-dashboard';
import { reviewPlacement } from '../../lib/placements';
import type { ReleaseDay } from './publication';

type Delivery = {
  status: string;
  dueAt: string;
  postId?: string;
  verifiedAt?: string;
  externalLink?: string;
};
const inPeriod = (date: string) => date >= periodStart && date <= periodEnd;

function distribution(now: Date, posts?: Delivery[]) {
  const scheduled = new Set<string>();
  const awaiting = new Set<string>();
  const published = new Set<string>();
  for (const post of posts ?? []) {
    if (post.status === 'rejected') continue;
    const due = Date.parse(post.dueAt);
    if (!Number.isFinite(due) || !inPeriod(localDate(new Date(due), analyticsZone))) continue;
    if (due > now.getTime()) {
      if (post.status === 'scheduled' && post.postId) scheduled.add(post.postId);
      continue;
    }
    const verified = Date.parse(post.verifiedAt ?? '');
    if (
      post.status === 'published' &&
      post.externalLink &&
      verified >= due &&
      verified <= now.getTime()
    ) {
      published.add(post.externalLink);
    } else {
      awaiting.add(post.postId || post.dueAt);
    }
  }
  return {
    socialPosts: posts ? published.size : null,
    socialScheduled: posts ? scheduled.size : null,
    socialAwaitingVerification: posts ? awaiting.size : null,
  };
}

export function operationsForDay(now: Date, releases: ReleaseDay[], posts?: Delivery[]) {
  const today = localDate(now, analyticsZone);
  const verified = releases.filter((r) => inPeriod(r.day) && r.day <= today);
  const changes = verified.flatMap((r) => r.guides);
  const firstDay = shiftDate(today, -((new Date(today).getUTCDay() + 6) % 7));
  const weeklyUpdates = new Set(
    releases
      .filter((r) => r.day >= firstDay && r.day <= today)
      .flatMap((r) => r.guides.filter((g) => g.type === 'update').map((g) => g.id)),
  );
  const done = verified.some((r) => r.day === today && r.guides.some((g) => g.type === 'new'));
  return {
    at: now.toISOString(),
    periodStart,
    periodEnd,
    today,
    newGuideAvailable: inPeriod(today) && !done,
    updatedThisWeek: weeklyUpdates.size,
    updatesRemainingThisWeek: Math.max(0, 5 - weeklyUpdates.size),
    newGuides: new Set(changes.filter((g) => g.type === 'new').map((g) => g.id)).size,
    improvedGuides: new Set(changes.filter((g) => g.type === 'update').map((g) => g.id)).size,
    ...distribution(now, posts),
    upcoming: calendar
      .filter((item) => inPeriod(item.day) && (item.day > today || (!done && item.day === today)))
      .slice(0, 7),
  };
}

type Build = { day: string; exportFiles?: number };
export function deployedBudget(today: string, releases: Build[]) {
  const dated = releases
    .filter((r) => r.day <= today && Number.isSafeInteger(r.exportFiles) && r.exportFiles! > 0)
    .sort((a, b) => a.day.localeCompare(b.day));
  const current = dated.at(-1);
  const previous = dated.findLast((r) => r.day <= shiftDate(today, -7));
  if (!current) return null;
  return {
    asOf: current.day,
    exportFiles: current.exportFiles!,
    priorAsOf: previous?.day ?? null,
    weeklyDelta: previous ? current.exportFiles! - previous.exportFiles! : null,
    filesUntilWarning: fileWarning - current.exportFiles!,
    filesUntilBlock: fileBlock - current.exportFiles!,
  };
}

const root = '.private/reports';
function read(file: string) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : undefined;
}

export function recordOperations() {
  const now = new Date();
  const releases = read(root + '/growth-releases.json') ?? [];
  const delivery = read('.private/social/state.json');
  const coverage = read(root + '/search-coverage-latest.json');
  const budget = read(root + '/export-budget.json');
  const experiment = read(root + '/placement-trial.json');
  const report = {
    ...operationsForDay(now, releases, delivery),
    deployedBudget: deployedBudget(localDate(now, analyticsZone), releases),
    submittedUrls: coverage?.submittedUrls ?? null,
    indexedSubmittedUrls: coverage?.indexedSubmittedUrls ?? null,
    indexingAsOf: coverage?.indexingAsOf ?? null,
    matchedExamples: coverage?.matched ?? null,
    exportFiles: budget?.count ?? null,
    filesUntilWarning: budget ? fileWarning - budget.count : null,
    filesUntilBlock: budget ? fileBlock - budget.count : null,
    adPlacementDecision: experiment ? reviewPlacement(experiment) : 'no-observation',
  };
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  const file = root + '/growth-operations-latest.json';
  fs.writeFileSync(file + '.' + process.pid, JSON.stringify(report, null, 2) + '\n', {
    mode: 0o600,
  });
  fs.renameSync(file + '.' + process.pid, file);
  writeGrowthDashboard(now);
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = recordOperations();
  console.log(
    report.today,
    'KST ·',
    report.newGuideAvailable ? 'Up to one guide if demand and sources support it' : 'No guide slot',
  );
  console.table(report.upcoming);
  console.log('Saved the private operations ledger and growth dashboard.');
}
