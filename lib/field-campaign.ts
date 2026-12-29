// Public post identifiers only. Never forward arbitrary query values to Analytics.
// This registry is intentionally independent of the ad placement allowlist.
const destinations = [
  ['pinterest', 'station-check', '/blog/ktx-vs-srt-high-speed-train-comparison-and-booking'],
  ['threads', 'garden-arrival', '/blog/korean-palaces-guide-gyeongbokgung-to-changdeokgung-2026'],
  ['instagram', 'market-units', '/blog/gwangjang-market-complete-food-guide'],
  ['threads', 'name-on-box', '/blog/packing-korean-shopping-liquids-and-souvenirs-for-your-flight'],
  ['pinterest', 'busan-first-night', '/blog/where-to-stay-in-busan-neighborhoods'],
  [
    'instagram',
    'wet-market',
    '/blog/seoul-rainy-day-itinerary-built-around-museums-markets-and-covered-streets',
  ],
  ['pinterest', 'shelf-price', '/blog/top-30-korean-skincare-products-worth-buying-2026'],
  ['instagram', 'tea-order', '/blog/winter-food-and-tea-walk-insadong-seoul'],
  ['tiktok', 'midnight-return', '/tools/leave-by'],
  [
    'pinterest',
    'grill-count',
    '/blog/korean-barbecue-ordering-guide-cuts-portions-grills-and-shared-side-dishes',
  ],
  ['pinterest', 'hot-drink', '/blog/winter-food-and-tea-walk-insadong-seoul'],
  ['instagram', 'snow-layers', '/blog/korea-winter-packing-checklist'],
] as const;

export function fieldLanding(path: string, search: string) {
  if (!search) return;
  const query = new URLSearchParams(search);
  const matches = (name: string, value: string) =>
    query.getAll(name).length === 1 && query.get(name) === value;
  if (!matches('utm_medium', 'social') || !matches('utm_campaign', 'ke_field')) return;
  const approved = destinations.find(
    ([source, content, destination]) =>
      path === destination && matches('utm_source', source) && matches('utm_content', content),
  );
  if (!approved) return;
  return {
    campaign_source: approved[0],
    campaign_medium: 'social',
    campaign_name: 'ke_field',
    campaign_content: approved[1],
  };
}
