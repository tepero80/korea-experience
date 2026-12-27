import { SITE_CONFIG } from './constants';
import type { GeneratedMeal } from './convenience-store-meals';
import type { CityResult } from './korean-city-quiz';
import type { FoodResult } from './korean-food-quiz';
import type { TypingResult } from './korean-typing-test';
import type { GeneratedKoreanName } from './name-generator';

export type CultureResult =
  | { slug: 'korean-name'; result: Pick<GeneratedKoreanName, 'surname' | 'givenName'> }
  | { slug: 'korean-food-quiz'; result: FoodResult }
  | { slug: 'korean-city-quiz'; result: CityResult }
  | { slug: 'korean-typing-test'; result: TypingResult }
  | { slug: 'convenience-store-meals'; result: GeneratedMeal };

export function cultureCard({ slug, result }: CultureResult) {
  const url = SITE_CONFIG.url + '/tools/' + slug;
  switch (slug) {
    case 'korean-name':
      return {
        slug,
        url,
        label: 'Korean name card',
        title: result.surname.romanized + ' ' + result.givenName.romanized,
        hangul: result.surname.korean + result.givenName.korean,
        detail: 'Name inspiration · ' + result.givenName.meaning,
        invitation: 'Pick your Korean name',
        color: '#183e95',
      };
    case 'korean-food-quiz':
      return {
        slug,
        url,
        label: 'My food personality',
        title: result.name,
        hangul: result.nameKo,
        detail: result.personality.slice(0, 3).join(' · '),
        invitation: 'Which dish are you?',
        color: '#a4321a',
      };
    case 'korean-city-quiz':
      return {
        slug,
        url,
        label: 'My Korean city match',
        title: result.name,
        hangul: result.nameKo,
        detail: result.personality,
        invitation: 'Find your city match',
        color: '#105e5c',
      };
    case 'korean-typing-test':
      return {
        slug,
        url,
        label: 'Hangul typing challenge',
        title: result.wpm + ' CPM',
        hangul: '한글 타자',
        detail:
          result.difficulty +
          ' · ' +
          result.time +
          's · ' +
          result.accuracy +
          '% of prompt correct',
        invitation: 'Try a typing challenge',
        color: '#53367c',
      };
    case 'convenience-store-meals':
      return {
        slug,
        url,
        label: 'My convenience store combo',
        title: result.combo.name,
        hangul: result.combo.nameKo,
        detail: result.items.map((item) => item.name).join(' + '),
        invitation: 'Build your own combo',
        color: '#8f3344',
      };
  }
}
