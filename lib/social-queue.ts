import fs from 'node:fs';
import { analyticsZone, localDate } from './reporting-date';
import type { SocialSource } from './social-link';

export interface SocialEntry extends Record<SocialSource, string> {
  slug: string;
  contentId: string;
  version: number;
  day: string;
  expires: string;
  title?: string;
  tip?: string;
  approved: boolean;
  rightsApproved: boolean;
  heroMediaId: string;
  photoMediaId?: string;
}

export class SocialError extends Error {}
export const manifest = 'data/social-queue.json';

export function readSocialQueue(): SocialEntry[] {
  if (!fs.existsSync(manifest)) return [];
  const entries: SocialEntry[] = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  if (!Array.isArray(entries)) throw new SocialError('Expected a social queue array.');
  return entries;
}

// Static pages share a snapshot. The publisher re-reads the working queue on each invocation.
export const socialQueue: SocialEntry[] = readSocialQueue();

function validDate(value: string) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

// Future campaigns need a guide marker before scheduling. The expiry date is inclusive.
export function activeCampaigns(entries: SocialEntry[], now = new Date()): SocialEntry[] {
  const today = localDate(now, analyticsZone);
  const days = new Set<string>();
  return entries.filter(({ day, expires }) => {
    const validExpiry = validDate(expires);
    if (validExpiry && expires < today) return false;
    if (!validExpiry || !validDate(day) || expires <= day)
      throw new SocialError('Check the posting day and expiry through the following day in Korea.');
    if (days.has(day)) throw new SocialError('Select only one campaign per Korean posting day.');
    days.add(day);
    return true;
  });
}
