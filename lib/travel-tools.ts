import type { Locale } from './i18n';
import { packingCopy } from '../data/localization/checklist';
import { arrivalCopy } from '../data/localization/airport';

export const TRANSPORT_SOURCE = {
  url: 'https://world.seoul.go.kr/policy/transportation/climate-card/',
  title: 'Seoul Metropolitan Government — Climate Card',
  checkedAt: '2026-10-30',
};
export const SHORT_PASSES = [
  { days: 1, won: 5000 },
  { days: 2, won: 8000 },
  { days: 3, won: 10000 },
  { days: 5, won: 15000 },
  { days: 7, won: 20000 },
] as const;
export function numberInRange(value: number, min: number, max: number, label: string) {
  if (!Number.isFinite(value) || value < min || value > max)
    throw new RangeError(`${label} must be between ${min} and ${max}.`);
  return value;
}
export interface PassInput {
  days: number;
  journeys: number;
  averageFare: number;
  needsCard: boolean;
  uncoveredCost: number;
  /** Each traveler takes this many journeys. Prices are per traveler. */
  travelers?: number;
  regularCardCost?: number;
}
export function comparePass(input: PassInput) {
  const travelers = input.travelers ?? 1;
  const regularCardCost = input.regularCardCost ?? 0;
  numberInRange(travelers, 1, 30, 'Travelers');
  numberInRange(regularCardCost, 0, 100000, 'Pay-as-you-go card purchase cost');
  numberInRange(input.days, 1, 7, 'Days');
  numberInRange(input.journeys, 0, 150, 'Journeys');
  numberInRange(input.averageFare, 1, 100000, 'Average fare');
  numberInRange(input.uncoveredCost, 0, 10000000, 'Uncovered transport');
  if (
    !Number.isInteger(input.days) ||
    !Number.isInteger(input.journeys) ||
    !Number.isInteger(travelers)
  )
    throw new RangeError('Days, journeys and travelers must be whole numbers.');
  const pass = SHORT_PASSES.find((p) => p.days >= input.days)!;
  const passCost = pass.won + (input.needsCard ? 3000 : 0);
  const regularFareCost = input.journeys * input.averageFare;
  const regularCost = regularFareCost + regularCardCost;
  return {
    assumptions: { ...input, travelers, regularCardCost },
    pass,
    passCost,
    regularCost,
    regularFareCost,
    passTripTotal: passCost + input.uncoveredCost,
    regularTripTotal: regularCost + input.uncoveredCost,
    saving: regularCost - passCost,
    groupPassTripTotal: (passCost + input.uncoveredCost) * travelers,
    groupRegularTripTotal: (regularCost + input.uncoveredCost) * travelers,
    groupSaving: (regularCost - passCost) * travelers,
    newCards: input.needsCard ? travelers : 0,
    breakEvenJourneys: Math.max(0, Math.ceil((passCost - regularCardCost) / input.averageFare)),
  };
}
export interface BudgetInput {
  days: number;
  nights: number;
  travelers: number;
  rooms: number;
  roomNight: number;
  foodDay: number;
  transportDay: number;
  activitiesDay: number;
  oneOff: number;
  bufferPercent: number;
}
export function calculateBudget(input: BudgetInput) {
  numberInRange(input.days, 1, 90, 'Days');
  numberInRange(input.nights, 0, 90, 'Nights');
  numberInRange(input.travelers, 1, 30, 'Travelers');
  numberInRange(input.rooms, 1, 30, 'Rooms');
  for (const k of ['days', 'nights', 'travelers', 'rooms'] as const)
    if (!Number.isInteger(input[k])) throw new RangeError(`${k} must be a whole number.`);
  for (const k of ['roomNight', 'foodDay', 'transportDay', 'activitiesDay', 'oneOff'] as const)
    numberInRange(input[k], 0, 10000000, k);
  numberInRange(input.bufferPercent, 0, 100, 'Buffer');
  const accommodation = input.nights * input.rooms * input.roomNight;
  const food = input.days * input.travelers * input.foodDay;
  const transport = input.days * input.travelers * input.transportDay;
  const activities = input.days * input.travelers * input.activitiesDay;
  const oneOff = input.travelers * input.oneOff;
  const subtotal = accommodation + food + transport + activities + oneOff;
  const buffer = Math.ceil((subtotal * input.bufferPercent) / 100);
  const total = subtotal + buffer;
  return {
    assumptions: { ...input },
    accommodation,
    food,
    transport,
    activities,
    oneOff,
    subtotal,
    buffer,
    total,
    perPerson: Math.ceil(total / input.travelers),
  };
}
export interface AirportInput {
  terminal: 'T1' | 'T2';
  readyTime: string;
  area: 'central' | 'hongdae' | 'gangnam' | 'other';
  people: number;
  bags: number;
  stepFree: boolean;
}
export function validateArrival(input: AirportInput) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.readyTime))
    throw new RangeError('Enter a valid ready-to-leave time.');
  numberInRange(input.people, 1, 15, 'Travelers');
  numberInRange(input.bags, 0, 30, 'Large bags');
  if (!Number.isInteger(input.people) || !Number.isInteger(input.bags))
    throw new RangeError('Travelers and bags must be whole numbers.');
}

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

export function seasonFor(month: number) {
  numberInRange(month, 1, 12, 'Month');
  if ([12, 1, 2].includes(month)) return 'winter';
  if ([6, 7, 8].includes(month)) return 'summer';
  return 'shoulder';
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
