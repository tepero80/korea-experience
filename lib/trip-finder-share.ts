import type { TripFinderInput } from './trip-finder';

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
