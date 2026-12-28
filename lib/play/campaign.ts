export const tracks = [
  'stage',
  'drama',
  'name',
  'food',
  'friends',
  'travel',
  'hangul',
  'life',
  'style',
  'games',
] as const;
export const PLAY_CAMPAIGN = 'ke31';
export const PLAY_EVENTS = [
  'play_start',
  'play_complete',
  'play_copy',
  'play_card',
  'play_share',
  'play_invite_open',
  'play_join',
] as const;

export const playSources = {
  instagram: 'social',
  tiktok: 'social',
  youtube: 'social',
  threads: 'social',
  pinterest: 'social',
  bluesky: 'social',
  reddit: 'social',
  itch: 'referral',
  directory: 'referral',
  friend: 'referral',
} as const;
export type PlaySource = keyof typeof playSources;
export type Creative = 'qr' | 'post' | 'profile' | 'link' | 'card' | 'embed' | 'remix';

export function isPlayId(v: unknown): v is string {
  if (typeof v !== 'string') return false;
  const match = /^([a-z]+)-(0[1-9]|[12][0-9]|30)$/.exec(v);
  return !!match && tracks.some((t) => t === match[1]);
}

export function readPlayId(search: string) {
  const ids = new URLSearchParams(search).getAll('id');
  return ids.length === 1 && isPlayId(ids[0]) ? ids[0] : null;
}

export function readMatch(hash: string, id: string) {
  const match = /^#match=([a-z]+-\d\d)\.([0-5])$/.exec(hash);
  return match && isPlayId(id) && match[1] === id ? Number(match[2]) : null;
}

export function isPlaySource(source: string, medium: string, content: string) {
  if (!Object.hasOwn(playSources, source) || playSources[source as PlaySource] !== medium)
    return false;
  const [id, creative, ...extra] = content.split('--');
  if (extra.length || !isPlayId(id)) return false;
  return (
    source === 'friend' ? ['card', 'link'] : ['post', 'profile', 'qr', 'link', 'embed', 'remix']
  ).includes(creative);
}

export function playLink(id: string, source: PlaySource, creative: Creative) {
  const medium = playSources[source],
    content = id + '--' + creative;
  if (!isPlaySource(source, medium, content)) throw Error('Unknown play campaign');
  const query = new URLSearchParams({
    id,
    utm_source: source,
    utm_medium: medium,
    utm_campaign: PLAY_CAMPAIGN,
    utm_content: content,
  });
  return 'https://koreaexperience.com/play?' + query;
}

export function playLanding(path: string, search: string) {
  if (path !== '/play') return;
  const id = readPlayId(search);
  if (!id) return;
  const params = new URLSearchParams(search);
  const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  if (
    keys.some((key) => params.getAll(key).length !== 1) ||
    [...params.keys()].some((key) => /^utm_/i.test(key) && !keys.includes(key))
  )
    return;
  const [source, medium, name, content] = keys.map((k) => params.get(k)!);
  if (
    name !== PLAY_CAMPAIGN ||
    content.split('--')[0] !== id ||
    !isPlaySource(source, medium, content)
  )
    return;
  return {
    campaign_source: source,
    campaign_medium: medium,
    campaign_name: name,
    campaign_content: content,
  };
}
