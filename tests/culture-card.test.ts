import assert from 'node:assert/strict';
import test from 'node:test';
import { drawNames } from '../app/(english)/tools/korean-name/draw';
import { cultureCard } from '../lib/culture-card';
import { quizQuestions as foods, calculateFoodType } from '../lib/korean-food-quiz';
import { quizQuestions as cities, cityResults, calculateCityResult } from '../lib/korean-city-quiz';
import { calculateTypingResult } from '../lib/korean-typing-test';
import { generateMeal, getItemsByIds, MEAL_COMBOS } from '../lib/convenience-store-meals';
import { POPULAR_GIVEN_NAMES } from '../lib/korean-names';

test('a name card needs no contact or name input and uses one of six distinct candidates', () => {
  for (const style of ['any', 'male', 'female'] as const) {
    const names = drawNames(style);
    assert.equal(names.length, 6);
    assert.equal(new Set(names.map((name) => name.givenName.korean)).size, 6);
    for (const name of names) {
      if (style !== 'any') assert.ok(POPULAR_GIVEN_NAMES[style].includes(name.givenName));
      const card = cultureCard({ slug: 'korean-name', result: name });
      assert.equal(card.hangul, name.surname.korean + name.givenName.korean);
      assert.equal(card.title, name.surname.romanized + ' ' + name.givenName.romanized);
      assert.equal(card.url, 'https://koreaexperience.com/tools/korean-name');
    }
  }
});

test('quiz cards show their match and traits but always invite friends to a fresh quiz', () => {
  for (const option of [0, 1]) {
    const food = calculateFoodType(foods.map(() => [option]));
    const city = cityResults[calculateCityResult(cities.map(() => [option]))];
    const dish = cultureCard({ slug: 'korean-food-quiz', result: food });
    const place = cultureCard({ slug: 'korean-city-quiz', result: city });
    assert.equal(dish.title, food.name);
    assert.equal(dish.hangul, food.nameKo);
    assert.ok(dish.detail.includes(food.personality[0]));
    assert.equal(place.title, city.name);
    assert.equal(place.hangul, city.nameKo);
    assert.ok(place.detail.includes(city.personality));
    assert.equal(dish.url, 'https://koreaexperience.com/tools/korean-food-quiz');
    assert.equal(place.url, 'https://koreaexperience.com/tools/korean-city-quiz');
  }
});

test('typing card reports the measured duration and prompt coverage without text or rank', () => {
  const result = {
    ...calculateTypingResult('한국어', '한국', 6, 'beginner'),
    typedText: 'PRIVATE',
    feedback: 'PRIVATE TOP 1%',
  };
  const card = cultureCard({ slug: 'korean-typing-test', result });
  assert.equal(card.title, '20 CPM');
  assert.match(card.detail, /66.7%/);
  assert.match(card.detail, /6s/);
  assert.doesNotMatch(JSON.stringify(card), /PRIVATE/);
  assert.equal(card.url, 'https://koreaexperience.com/tools/korean-typing-test');
});

test('the store combo card contains actual item names, no price promises or budget', () => {
  const meal = generateMeal('meal', 5000)!;
  const card = cultureCard({ slug: 'convenience-store-meals', result: meal });
  assert.equal(card.title, meal.combo.name);
  for (const item of meal.items) assert.ok(card.detail.includes(item.name));
  assert.doesNotMatch(card.detail, /₩|5000/);
  assert.equal(card.url, 'https://koreaexperience.com/tools/convenience-store-meals');
});

test('the shrimp snack has the same name on the menu and shared card', () => {
  const combo = MEAL_COMBOS.find(row => row.id === 'beer-time')!;
  const items = getItemsByIds(combo.items);
  const card = cultureCard({ slug: 'convenience-store-meals', result: { ...generateMeal('meal', 5000)!, combo, items } });
  assert.equal(items.find(item => item.nameKo === '새우깡')!.name, 'Shrimp crackers');
  assert.match(card.detail, /Shrimp crackers/);
});
