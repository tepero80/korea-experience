const outings = {
  food: {
    style: { single: 'A market lunch', walk: 'A food walk' },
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
    style: { single: 'A closer look at history', walk: 'A heritage walk' },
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
    style: { single: 'A quiet waterside break', walk: 'A waterfront walk' },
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
    arrival:
      'Start at Olympic Park Station, Exit 3. Follow the signs for KSPO Dome inside the park.',
    transit: 'Check where your train ends and the last transfer that gets you to your stay.',
  },
  gocheok: {
    name: 'Gocheok Sky Dome',
    guide: 'gocheok-sky-dome-concert-arrival-and-return',
    arrival: 'Check that your Line 1 train stops at Guil. Start at Exit 2 and follow event signs.',
    transit:
      'Check the last train from Guil that reaches your stop. Save a backup ride before the show.',
  },
  inspire: {
    name: 'INSPIRE Arena',
    guide: 'inspire-arena-event-shuttle-and-airport-return',
    arrival:
      'Use the boarding point in your show’s shuttle notice. Check whether you need a separate booking.',
    transit: 'Confirm the return shuttle’s drop-off and the last onward connection from that stop.',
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

export function findTrip(input: TripFinderInput) {
  if (input.interest !== 'concert') {
    const outing = outings[input.interest];
    return {
      kind: 'outing' as const,
      guide: outing[input.area][input.pace],
      style: outing.style[input.pace],
    };
  }
  const venue = concerts[input.venue];
  return {
    kind: 'concert' as const,
    guide: venue.guide,
    style: `A concert night at ${venue.name}`,
    arrival: venue.arrival,
    home:
      input.return === 'transit'
        ? venue.transit
        : 'Agree on a permitted pickup point with your driver and a backup if staff redirect the crowd.',
  };
}

export function readTripFinderShare(search: string): TripFinderInput | null {
  const params = new URLSearchParams(search);
  if (!params.has('v')) return null;
  if (params.get('v') !== '1') throw Error('Unsupported trip finder version.');
  return tripFinderChoices(params);
}

export function tripFinderChoices(params: URLSearchParams | FormData): TripFinderInput {
  const interest = params.get('interest');
  if (interest === 'concert') {
    const venue = params.get('venue');
    const home = params.get('return');
    if (
      (venue === 'kspo' || venue === 'gocheok' || venue === 'inspire') &&
      (home === 'transit' || home === 'ride')
    )
      return { interest, venue, return: home };
  } else {
    const area = params.get('area');
    const pace = params.get('pace');
    if (
      (interest === 'food' || interest === 'history' || interest === 'water') &&
      (area === 'capital' || area === 'beyond') &&
      (pace === 'single' || pace === 'walk')
    )
      return { interest, area, pace };
  }
  throw Error('Invalid trip finder choices.');
}

export function tripFinderShareUrl(input: TripFinderInput) {
  const choices = tripFinderChoices(new URLSearchParams(input));
  const params = new URLSearchParams({ v: '1', ...choices });
  return 'https://koreaexperience.com/tools/trip-finder?' + params.toString();
}
