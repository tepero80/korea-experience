import { KOREAN_SURNAMES, POPULAR_GIVEN_NAMES } from '@/lib/korean-names';

export type NameStyle = 'any' | 'male' | 'female';

export function drawNames(style: NameStyle) {
  const pool =
    style === 'any'
      ? [...POPULAR_GIVEN_NAMES.male, ...POPULAR_GIVEN_NAMES.female]
      : [...POPULAR_GIVEN_NAMES[style]];
  return Array.from({ length: 6 }, () => ({
    surname: KOREAN_SURNAMES[Math.floor(Math.random() * KOREAN_SURNAMES.length)],
    givenName: pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
  }));
}
