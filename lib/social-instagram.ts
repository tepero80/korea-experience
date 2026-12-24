import type { SocialEntry } from './social-queue';

export function instagramGuides<T extends Pick<SocialEntry, 'day' | 'expires'>>(
  links: T[],
  now: number,
) {
  let nextChange = Infinity;
  const active = links.filter(({ day, expires }) => {
    const opens = Date.parse(day + 'T20:00:00+09:00');
    const closes = Date.parse(expires + 'T23:59:59.999+09:00') + 1;
    if (now >= closes) return false;
    nextChange = Math.min(nextChange, now < opens ? opens : closes);
    return now >= opens;
  });
  return { active, nextChange };
}
