import { culturePaths } from '../../lib/culture-tools';
import { SITE_CONFIG } from '../../lib/constants';
import { analyticsZone, localDate, shiftDate } from '../reporting/growth-goals';
import type { TrackedInspection } from '../reporting/inspection-checkpoints';

export type GuideChange = {
  id: string;
  route: string;
  type: 'new' | 'update';
  indexable?: boolean;
};
export type ReleaseDay = { day: string; guides: GuideChange[] };
type Revision = { commit: string; verifiedAt: string };

export function checkCadence(day: string, guides: GuideChange[], history: ReleaseDay[]) {
  const start = shiftDate(day, -((new Date(day).getUTCDay() + 6) % 7));
  const nextMonday = shiftDate(start, 7);
  const fresh = new Set<string>();
  const improved = new Set<string>();
  for (const release of [...history, { day, guides }]) {
    if (release.day < start || release.day >= nextMonday) continue;
    for (const guide of release.guides) {
      if (guide.type === 'update') improved.add(guide.id);
      else if (release.day === day) fresh.add(guide.id);
    }
  }
  if (fresh.size > 1) throw Error('Only one new English guide per Korean calendar day.');
  if (improved.size > 5) throw Error('This week already has five guide improvements.');
}

export function addCheckpoint(
  previous: TrackedInspection | undefined,
  guide: GuideChange,
  revision: Revision,
): TrackedInspection {
  if (
    previous?.releaseCommit === revision.commit ||
    previous?.substantiveUpdates?.some((item) => item.commit === revision.commit)
  )
    return previous;
  const day = localDate(new Date(revision.verifiedAt), analyticsZone);
  const due = [7, 14, 28].map((days) => shiftDate(day, days));
  const result: TrackedInspection = {
    ...previous,
    id: guide.id,
    url: SITE_CONFIG.url + guide.route,
    checksDue: [...new Set([...(previous?.checksDue ?? []), ...due])].sort(),
  };
  if (guide.type === 'new' && !previous?.releaseCommit) {
    result.releaseCommit = revision.commit;
    result.verifiedPublicAt = revision.verifiedAt;
  } else {
    result.substantiveUpdates = [...(previous?.substantiveUpdates ?? []), revision];
  }
  return result;
}

export const releasePages: readonly string[] = Object.freeze([
  '/play',
  '/advertise',
  '/tools/trip-finder',
  '/tools/leave-by',
  ...culturePaths,
]);

export async function notifyIndexNow(routes: string[], key: string, transport = fetch) {
  const origin = SITE_CONFIG.url;
  if (
    !routes.length ||
    routes.some((path) => !/^\/blog\/[a-z0-9-]+$/.test(path) && !releasePages.includes(path))
  )
    throw Error('Only verified guides and approved release pages can be submitted.');
  const keyLocation = origin + '/indexnow.txt';
  const proof = await transport(keyLocation, {
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!/^[a-z0-9-]{8,128}$/i.test(key) || !proof.ok || (await proof.text()).trim() !== key)
    throw Error('Public IndexNow verification file missing or out of date.');
  const response = await transport('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      host: new URL(origin).hostname,
      key,
      keyLocation,
      urlList: [...new Set(routes)].map((route) => origin + route),
    }),
  });
  if (response.status !== 200 && response.status !== 202)
    throw Error('IndexNow returned HTTP ' + response.status);
  return response.status;
}
