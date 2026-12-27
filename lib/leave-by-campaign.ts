export const LEAVE_BY_PATH = '/tools/leave-by';
export const LEAVE_BY_CAMPAIGN = 'leave_by';

export const leaveBySources = {
  instagram: { medium: 'social', content: 'profile' },
  clock: { medium: 'referral', content: 'video_clock' },
  pinterest: { medium: 'social', content: 'flight_clock' },
  threads: { medium: 'social', content: 'flight_math' },
  shared: { medium: 'referral', content: 'group_card' },
} as const;

type Source = keyof typeof leaveBySources;

export function leaveByLink(source: Source) {
  const { medium, content } = leaveBySources[source];
  const params = new URLSearchParams({
    utm_source: source,
    utm_medium: medium,
    utm_campaign: LEAVE_BY_CAMPAIGN,
    utm_content: content,
  });
  return 'https://koreaexperience.com' + LEAVE_BY_PATH + '?' + params.toString();
}

export function leaveByLanding(path: string, search: string) {
  if (path !== LEAVE_BY_PATH || !search) return;
  const query = new URLSearchParams(search);
  const source = query.get('utm_source');
  if (!source || !Object.hasOwn(leaveBySources, source)) return;
  const { medium, content } = leaveBySources[source as Source];
  const matches = (key: string, value: string) =>
    query.getAll(key).length === 1 && query.get(key) === value;
  if (
    !matches('utm_source', source) ||
    !matches('utm_medium', medium) ||
    !matches('utm_campaign', LEAVE_BY_CAMPAIGN) ||
    !matches('utm_content', content)
  )
    return;
  return {
    campaign_source: source,
    campaign_medium: medium,
    campaign_name: LEAVE_BY_CAMPAIGN,
    campaign_content: content,
  };
}
