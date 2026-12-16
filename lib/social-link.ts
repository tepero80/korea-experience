export const channels = ['pinterest', 'instagram', 'threads'] as const;
export type SocialSource = (typeof channels)[number];
export const socialCampaign = 'ke90';
export const socialMedium = 'social';

export function isSocialSource(value: string | null): value is SocialSource {
  return channels.some((channel) => channel === value);
}

export function socialLink(slug: string, contentId: string, source: SocialSource) {
  const url = new URL('/blog/' + slug, 'https://koreaexperience.com');
  url.search = new URLSearchParams({
    utm_source: source,
    utm_medium: socialMedium,
    utm_campaign: socialCampaign,
    utm_content: contentId,
  }).toString();
  return url.href;
}
