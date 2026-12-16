import type { Locale } from './i18n';
import { packingCopy } from '../data/localization/checklist';
import { arrivalCopy } from '../data/localization/airport';
import { seasonFor, validateArrival, type AirportInput } from './travel-calculations';

export * from './travel-calculations';

export function airportOptions(input: AirportInput, locale: Locale = 'en') {
  validateArrival(input);
  const t = arrivalCopy(locale);
  const hour = Number(input.readyTime.slice(0, 2));
  const late = hour >= 21 || hour < 6;
  const capacity = input.people > 3 || input.bags > 2;
  const notes = [t('stop', { terminal: input.terminal }), t('address')];
  if (late) notes.push(t('late'));
  if (capacity) notes.push(t('capacity'));
  if (input.stepFree) notes.push(t('access'));
  const hongdae = input.area === 'hongdae';
  const options = [
    {
      id: 'rail',
      title: t(hongdae ? 'railHongdae' : 'rail'),
      fit: t(hongdae ? 'railHongdaeFit' : 'railFit'),
      verify: t('railVerify'),
    },
    {
      id: 'bus',
      title: t('bus'),
      fit: t('busFit'),
      verify: t('busVerify'),
    },
    {
      id: 'taxi',
      title: t(capacity ? 'bigTaxi' : 'taxi'),
      fit: t(late || input.stepFree ? 'taxiLate' : 'taxiFit'),
      verify: t('taxiVerify'),
    },
  ];
  // A late-evening check is not proof rail has stopped. Keep useful public
  // transport first at 21–22h; prioritize a fallback only closer to overnight.
  const overnight = hour >= 23 || hour < 6;
  if (overnight) options.sort((a, b) => Number(b.id === 'taxi') - Number(a.id === 'taxi'));
  else if (input.area === 'gangnam' && !input.stepFree)
    options.sort((a, b) => Number(b.id === 'bus') - Number(a.id === 'bus'));
  return { assumptions: { ...input }, late, overnight, capacity, options, notes };
}
export function isRainyDayPlace(place: { id: string }) {
  return ['seoul-craft-museum', 'national-museum-korea', 'gwangjang-market'].includes(place.id);
}

export function preparationChecklist(
  month: number,
  needs: { children: boolean; dietary: boolean; accessibility: boolean },
  locale: Locale = 'en',
) {
  const season = seasonFor(month);
  const t = packingCopy(locale);
  const list = [
    { id: 'entry', group: t('before'), text: t('entryItem') },
    { id: 'hotel', group: t('before'), text: t('hotelItem') },
    { id: 'arrival', group: t('arrival'), text: t('arrivalItem') },
    { id: 'payment', group: t('arrival'), text: t('paymentItem') },
    { id: 'booking', group: t('booking'), text: t('bookingItem') },
    { id: 'weather', group: t('weather'), text: t('weatherItem') },
    { id: 'return', group: t('departure'), text: t('returnItem') },
    { id: season, group: t('season'), text: t(`${season}Item` as const) },
  ];
  if (month === 11 || month === 3)
    list.push({ id: 'cold-shoulder', group: t('season'), text: t('coldItem') });
  if (needs.children) list.push({ id: 'children', group: t('needs'), text: t('childrenItem') });
  if (needs.dietary) list.push({ id: 'dietary', group: t('needs'), text: t('dietaryItem') });
  if (needs.accessibility)
    list.push({ id: 'accessibility', group: t('needs'), text: t('accessItem') });
  return { season, items: list };
}
export const KRW = new Intl.NumberFormat('en', {
  style: 'currency',
  currency: 'KRW',
  maximumFractionDigits: 0,
});
