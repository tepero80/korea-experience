import { getDestinations } from './destinations';
import { guideHeroPhotograph, mediaFor, type EditorialMedia } from './media';

export const featuredCities = [
  {
    id: 'busan',
    name: 'Busan',
    x: 336,
    y: 348,
    photo: 'busan-base-haeundae-panorama',
    place: 'Haeundae Beach',
    note: 'Follow the coast from Haeundae’s beach trains to a temple on the rocks.',
    guides: [
      [
        'busan-haeundae-sky-capsule',
        'Sky Capsule or Beach Train?',
        'haeundae-sky-capsule-vs-beach-train',
      ],
      [
        'busan-haedong-yonggungsa-coast',
        'Getting to Haedong Yonggungsa',
        'osiria-to-haedong-yonggungsa-temple',
      ],
      [
        'busan-dadaepo-beach-sunset',
        'Take the metro to sunset at Dadaepo',
        'dadaepo-beach-from-busan-metro',
      ],
    ],
  },
  {
    id: 'seoul',
    name: 'Seoul',
    x: 188,
    y: 138,
    photo: 'seoul-eunpyeong-hanok-and-bukhansan-2020',
    place: 'Eunpyeong Hanok Village',
    note: 'Walk beneath the tiled roofs, then head to the market for a seat at the counter.',
    guides: [
      [
        'exp-c-hanbok-palace-pond',
        'What to wear to the palace',
        'hanbok-rental-complete-guide-styles-and-pricing',
      ],
      ['market-food', 'Lunch at Gwangjang Market', 'gwangjang-market-complete-food-guide'],
      [
        'exp-c-insadong-tea-tray',
        'Warm up in an Insadong teahouse',
        'winter-food-and-tea-walk-insadong-seoul',
      ],
    ],
  },
  {
    id: 'gyeongju',
    name: 'Gyeongju',
    x: 347,
    y: 289,
    photo: 'gyeongju-donggung-wolji-twilight',
    place: 'Wolji Pond',
    note: 'Start with Silla treasures at the museum and stay for the reflections at Wolji Pond.',
    guides: [
      [
        'gyeongju-bulguksa-temple',
        'Bulguksa and Seokguram in a day',
        'gyeongju-bulguksa-seokguram-without-a-car',
      ],
      [
        'gyeongju-museum-silla-history-gallery-exterior',
        'A closer look at Silla history',
        'gyeongju-national-museum-silla-and-wolji-galleries',
      ],
      [
        'gyeongju-woljeonggyo-evening',
        'Cross the bridge after dark',
        'gyeongju-donggung-wolji-woljeonggyo-evening-walk',
      ],
    ],
  },
  {
    id: 'jeonju',
    name: 'Jeonju',
    x: 199,
    y: 292,
    photo: 'jeonju-hanok-rooftops-overview',
    place: 'Hanok Village',
    note: 'Look down over the roofs from Omokdae, then walk to Nambu Market for lunch.',
    guides: [
      [
        'jeonju-gyeonggijeon-courtyard',
        'A walk through Hanok Village',
        'jeonju-gyeonggijeon-omokdae-walking-route',
      ],
      [
        'jeonju-nambu-pisundae-jjw-2024',
        'Lunch at Nambu Market',
        'jeonju-nambu-market-eating-plan',
      ],
      [
        'jeonju-rail-station-hanok-transfer',
        'From the station to Hanok Village',
        'jeonju-station-to-hanok-village',
      ],
    ],
  },
  {
    id: 'jeju',
    name: 'Jeju',
    x: 156,
    y: 502,
    photo: 'jeju-hamdeok-beach-2025',
    place: 'Hamdeok Beach',
    note: 'Pick a stretch of shoreline, from the shallows at Hamdeok to the slopes of Seongsan.',
    guides: [
      [
        'archive-jeju-hamdeok-coastal-view-2026',
        'A bus to Hamdeok Beach',
        'jeju-airport-to-hamdeok-beach-by-bus',
      ],
      [
        'jeju-seongsan-ilchulbong-visitor-approach-2022',
        'Climb Seongsan Ilchulbong',
        'seongsan-ilchulbong-by-bus-from-jeju-city',
      ],
      [
        'archive-jeju-black-pork-charcoal-2015',
        'Where to try Jeju black pork',
        'jeju-black-pork-where-to-eat-on-the-island',
      ],
    ],
  },
  {
    id: 'sokcho',
    name: 'Sokcho',
    x: 302,
    y: 83,
    photo: 'archive-seoraksan-rocky-valley-autumn-2015',
    place: 'Seoraksan National Park',
    note: 'Spend the morning in the mountains and the afternoon along the harbor.',
    guides: [
      [
        'places-seoraksan-cable-car-photo',
        'A cable car into Seoraksan',
        'seoraksan-cable-car-flexible-sokcho-day',
      ],
      [
        'sokcho-gaetbae-ferry',
        'Catch the Gaetbae ferry',
        'sokcho-market-gaetbae-abai-village-walk',
      ],
      [
        'archive-sokcho-daepo-stuffed-squid-2008',
        'Stuffed squid in Sokcho',
        'sokcho-squid-and-abai-sundae',
      ],
    ],
  },
] as const;

export type FeaturedCityId = (typeof featuredCities)[number]['id'];

// Only presentation fields cross into the browser. Source and reuse details live at the credit link.
export function displayPhoto(photo: EditorialMedia) {
  const { id, src, srcSet, width, height, alt, focal, credit } = photo;
  return {
    id,
    src,
    srcSet,
    width,
    height,
    alt,
    focal,
    byline: credit.author + ' · ' + credit.license,
  };
}

export type DisplayPhoto = ReturnType<typeof displayPhoto>;

export function postcardPhoto(id: string) {
  const asset = mediaFor(id);
  if (!asset || !guideHeroPhotograph(id, asset.src))
    throw Error('Missing licensed postcard photo: ' + id);
  return displayPhoto(asset);
}

export type Postcard = {
  id: FeaturedCityId;
  x: number;
  y: number;
  name: string;
  nameKo: string;
  label: string;
  photo: DisplayPhoto;
  place: string;
  note: string;
  href: string;
  visit: string;
  guidesTitle: string;
  guides: { title: string; href: string; photo: DisplayPhoto; englishFallback?: boolean }[];
};

export function homePostcards(): Postcard[] {
  const destinations = getDestinations();
  return featuredCities.map(({ id, name, x, y, note, photo, place, guides }) => {
    const city = destinations.find((region) => region.id === id && region.indexable);
    if (!city) throw Error('Missing postcard destination: ' + id);
    return {
      id,
      name,
      x,
      y,
      note,
      place,
      label: name,
      nameKo: city.nameKo.split('·')[0],
      photo: postcardPhoto(photo),
      href: '/destinations/' + id,
      visit: 'Explore ' + name,
      guidesTitle: name + ' guides',
      guides: guides.map(([image, title, slug]) => {
        if (!city.posts.some((p) => p.slug === slug)) throw Error('Check postcard guide: ' + slug);
        return { title, href: '/blog/' + slug, photo: postcardPhoto(image) };
      }),
    };
  });
}
