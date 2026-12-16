import { finderCopy } from '../data/localization/finder';
import type { Locale } from './i18n';

const outings = {
  food: {
    capital: {
      single: 'gwangjang-market-complete-food-guide',
      walk: 'suwon-nammun-market-lunch-walk',
    },
    beyond: {
      single: 'daejeon-station-to-jungang-market-short-visit',
      walk: 'sokcho-market-gaetbae-abai-village-walk',
    },
  },
  history: {
    capital: {
      single: 'national-museum-korea-first-permanent-gallery-visit',
      walk: 'suwon-hwaseong-fortress-a-deep-dive-into-king-jeongjo-legacy-2026',
    },
    beyond: {
      single: 'iksan-wanggung-ri-baekje-palace-site',
      walk: 'gyeongju-donggung-wolji-woljeonggyo-evening-walk',
    },
  },
  water: {
    capital: {
      single: 'suwon-gwanggyo-lake-park-short-walk',
      walk: 'songdo-central-park-visit-plan',
    },
    beyond: {
      single: 'dadaepo-beach-from-busan-metro',
      walk: 'gangneung-gyeongpo-lake-and-beach-walk',
    },
  },
};

const concerts = {
  kspo: {
    name: 'KSPO Dome',
    guide: 'kspo-dome-olympic-park-station-concert-route',
  },
  gocheok: {
    name: 'Gocheok Sky Dome',
    guide: 'gocheok-sky-dome-concert-arrival-and-return',
  },
  inspire: {
    name: 'INSPIRE Arena',
    guide: 'inspire-arena-event-shuttle-and-airport-return',
  },
};

export const tripFinderGuides = [
  ...Object.values(outings).flatMap(({ capital, beyond }) => [
    ...Object.values(capital),
    ...Object.values(beyond),
  ]),
  ...Object.values(concerts).map(({ guide }) => guide),
];

export type TripFinderInput =
  | { interest: keyof typeof outings; area: 'capital' | 'beyond'; pace: 'single' | 'walk' }
  | { interest: 'concert'; venue: keyof typeof concerts; return: 'transit' | 'ride' };

export function findTrip(input: TripFinderInput, locale: Locale = 'en') {
  const t = finderCopy(locale);
  if (input.interest !== 'concert') {
    const outing = outings[input.interest];
    return {
      kind: 'outing' as const,
      guide: outing[input.area][input.pace],
      style: t(`${input.interest}${input.pace === 'single' ? 'Single' : 'Walk'}` as const),
    };
  }
  const venue = concerts[input.venue];
  return {
    kind: 'concert' as const,
    guide: venue.guide,
    style: t('concertStyle', { venue: venue.name }),
    arrival: t(`${input.venue}Arrival` as const),
    home: input.return === 'transit' ? t(`${input.venue}Transit` as const) : t('pickup'),
  };
}

export { readTripFinderShare, tripFinderChoices, tripFinderShareUrl } from './trip-finder-share';
