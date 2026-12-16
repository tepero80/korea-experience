import { isLocalizedLocale } from './i18n';
import { readTripFinderShare, tripFinderShareUrl } from './trip-finder-share';
import {
  airportShareUrl,
  budgetShareUrl,
  checklistShareUrl,
  passShareUrl,
  rainShareUrl,
  readAirportShare,
  readBudgetShare,
  readChecklistShare,
  readPassShare,
  readRainShare,
} from './tool-share';

/** A downloadable image may contain only the same validated public tool inputs as its link. */
export function shareCardUrl(raw: string) {
  const url = new URL(raw);
  if (url.origin !== 'https://koreaexperience.com' || url.username || url.password)
    throw Error('Invalid public card destination.');
  const base = url.origin + url.pathname.replace(/\/$/, '');
  if (/^\/blog\/[a-z0-9-]+\/?$/.test(url.pathname)) return base;
  const article = url.pathname.match(/^\/([a-z-]+)\/blog\/[a-z0-9-]+\/?$/);
  if (article && isLocalizedLocale(article[1])) return base;
  const prefixed = url.pathname.match(/^\/([a-z-]+)(\/tools\/[a-z-]+)$/);
  const route = prefixed && isLocalizedLocale(prefixed[1]) ? prefixed[2] : url.pathname;
  function withInputs<T>(read: (search: string) => T | null, write: (value: T) => string) {
    const value = read(url.search);
    return value ? base + new URL(write(value)).search : base;
  }
  switch (route) {
    case '/tools/transit-pass':
      return withInputs(readPassShare, passShareUrl);
    case '/tools/trip-budget':
      return withInputs(readBudgetShare, budgetShareUrl);
    case '/tools/airport-transfer':
      return withInputs(readAirportShare, airportShareUrl);
    case '/tools/packing-checklist':
      return withInputs(readChecklistShare, checklistShareUrl);
    case '/tools/rainy-day':
      return withInputs(readRainShare, rainShareUrl);
    case '/tools/trip-finder':
      return withInputs(readTripFinderShare, tripFinderShareUrl);
  }
  if (url.pathname === '/tools/itinerary') return base;
  throw Error('This destination has no reviewed public share-card contract.');
}
