export const DEBUT_PATH = '/tools/kpop-stage-name';
export const DEBUT_CAMPAIGN = 'k_debut';

export const debutSources = {
  instagram: { medium: 'social', content: 'bio_directory' },
  pinterest: { medium: 'social', content: 'quiz_pin' },
  threads: { medium: 'social', content: 'quiz_thread' },
  youtube: { medium: 'social', content: 'shorts_profile' },
  tiktok: { medium: 'social', content: 'video_profile' },
  friend: { medium: 'referral', content: 'crew_invite' },
  direct: { medium: 'referral', content: 'short_code' },
} as const;

export const DEBUT_EVENTS = [
  'debut_start',
  'debut_complete',
  'debut_invite_open',
  'debut_join',
  'debut_copy',
  'debut_card',
  'debut_native',
] as const;

type Source = keyof typeof debutSources;

function parameters(source: Source) {
  const { medium, content } = debutSources[source];
  return {
    utm_source: source,
    utm_medium: medium,
    utm_campaign: DEBUT_CAMPAIGN,
    utm_content: content,
  };
}

export function debutLink(source: Source): string {
  return 'https://koreaexperience.com' + DEBUT_PATH + '?' + new URLSearchParams(parameters(source));
}

export function debutLanding(path: string, search: string) {
  if (path !== DEBUT_PATH || !search) return;
  const query = new URLSearchParams(search);
  const source = query.get('utm_source');
  if (!source || !Object.hasOwn(debutSources, source)) return;
  const expected = parameters(source as Source);
  for (const key of query.keys()) {
    if (/^utm_/i.test(key) && !Object.hasOwn(expected, key)) return;
  }
  for (const [key, value] of Object.entries(expected)) {
    const values = query.getAll(key);
    if (values.length !== 1 || values[0] !== value) return;
  }
  return {
    campaign_source: expected.utm_source,
    campaign_medium: expected.utm_medium,
    campaign_name: expected.utm_campaign,
    campaign_content: expected.utm_content,
  };
}
