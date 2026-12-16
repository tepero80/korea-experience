import type { PostMetadata } from './posts';
import schedule from '../data/ad-schedule.json';
import adConfig from '../data/ad-config.json';

type Period = { start: string; end: string };
export type Sponsor = Period & {
  slugs: string[];
  name: string;
  headline: string;
  description: string;
  cta: string;
  href: string;
};
export type AdTrial = Period & {
  mode: 'move' | 'second';
  secondSlot?: string;
  control: string[];
  treatment: Record<string, string>;
};
export type Placement =
  | (Omit<Sponsor, 'slugs'> & { kind: 'sponsor' })
  | (Period & { kind: 'move' | 'second'; heading: string; secondSlot?: string });

export const adSchedule = schedule as { sponsors: Sponsor[]; trial: AdTrial | null };

export function validateSchedule(posts: PostMetadata[], { sponsors, trial } = adSchedule) {
  const inventory = new Map(posts.map((post) => [post.slug, post]));
  const selected = sponsors.flatMap((ad) => ad.slugs);
  if (trial) selected.push(...trial.control, ...Object.keys(trial.treatment));
  if (new Set(selected).size !== selected.length || sponsors.some((ad) => !ad.slugs.length))
    throw Error('Check for overlapping placements or empty guide lists.');
  for (const slug of selected) {
    const post = inventory.get(slug);
    if (
      !post ||
      /(?:^|-)(?:medical|emergency|medication|healthcare|visa|safety|legal)(?:-|$)/.test(slug)
    )
      throw Error('Missing or sensitive placement target: ' + slug);
    const placement = placementFor(post, sponsors, trial);
    if (placement && placement.kind !== 'sponsor' && !placement.heading?.trim())
      throw Error('Missing placement heading: ' + slug);
  }
  if (trial && (!trial.control.length || !Object.keys(trial.treatment).length))
    throw Error('Empty placement experiment.');
}

function date(value: string) {
  const time = Date.parse(value);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value)
    throw Error('Invalid advertising date.');
  return time;
}

export function placementFor(
  post: Pick<PostMetadata, 'slug' | 'indexable' | 'reviewed' | 'readTime'>,
  sponsors: Sponsor[],
  trial: AdTrial | null,
): Placement | null {
  const direct = sponsors.filter((sponsor) => sponsor.slugs.includes(post.slug));
  const control = trial?.control.includes(post.slug);
  const treated = trial && Object.hasOwn(trial.treatment, post.slug);
  if (!direct.length && !control && !treated) return null;
  if (!post.reviewed || !post.indexable || !(parseInt(post.readTime ?? '', 10) >= 4))
    throw Error('Placements require an indexable long-form reviewed article: ' + post.slug);
  if (direct.length + Number(!!control) + Number(!!treated) !== 1)
    throw Error('A guide can participate in one campaign at a time: ' + post.slug);
  if (direct.length) {
    const { slugs, ...ad } = direct[0];
    const destination = new URL(ad.href);
    if (
      destination.protocol !== 'https:' ||
      destination.username ||
      destination.password ||
      date(ad.end) < date(ad.start) ||
      ![ad.name, ad.headline, ad.description, ad.cta].every((s) => s.trim())
    )
      throw Error('Incomplete sponsor copy, dates or destination.');
    return { ...ad, kind: 'sponsor' };
  }
  if (
    !trial ||
    date(trial.end) - date(trial.start) < 13 * 86400000 ||
    !trial.control.length ||
    !Object.keys(trial.treatment).length ||
    !['move', 'second'].includes(trial.mode) ||
    (trial.mode === 'second' &&
      (!/^\d{10}$/.test(trial.secondSlot ?? '') || trial.secondSlot === adConfig.articleSlot))
  )
    throw Error('Check trial dates, comparison groups and slot.');
  return control
    ? null
    : {
        kind: trial.mode,
        start: trial.start,
        end: trial.end,
        heading: trial.treatment[post.slug],
        secondSlot: trial.secondSlot,
      };
}

type Cohort = {
  pageViews: number;
  estimatedUsd: number;
  readingRate: number;
  completionRate: number;
};

export function reviewPlacement({
  days,
  control,
  variant,
  policyIssue,
  layoutRegression,
}: {
  days: number;
  control: Cohort;
  variant: Cohort;
  policyIssue?: boolean;
  layoutRegression?: boolean;
}) {
  if (policyIssue || layoutRegression) return 'revert';
  if (
    !Number.isSafeInteger(days) ||
    days < 1 ||
    [control, variant].some(
      (group) =>
        !group ||
        !Number.isSafeInteger(group.pageViews) ||
        group.pageViews < 0 ||
        !Number.isFinite(group.estimatedUsd) ||
        group.estimatedUsd < 0 ||
        [group.readingRate, group.completionRate].some(
          (rate) => !Number.isFinite(rate) || rate < 0 || rate > 1,
        ),
    )
  )
    return 'unverified';
  if (
    (control.readingRate > 0 && variant.readingRate <= control.readingRate * 0.9) ||
    (control.completionRate > 0 && variant.completionRate <= control.completionRate * 0.9)
  )
    return 'revert';
  if (control.readingRate === 0 || control.completionRate === 0) return 'unverified';
  if (days < 14 || Math.min(control.pageViews, variant.pageViews) < 1000) return 'extend';
  return variant.estimatedUsd / variant.pageViews > control.estimatedUsd / control.pageViews
    ? 'review-winner'
    : 'keep-control';
}
