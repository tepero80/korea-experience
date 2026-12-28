import assert from 'node:assert/strict';
import test from 'node:test';
import { categories, challenges } from '../lib/play/catalog';

test('each category has thirty stable, unique challenge links', () => {
  assert.deepEqual(categories, [
    'stage',
    'drama',
    'name',
    'food',
    'friends',
    'travel',
    'hangul',
    'life',
    'style',
    'games',
  ]);
  assert.equal(challenges.length, 300);
  for (const category of categories) {
    const cards = challenges.filter((card) => card.category === category);
    const ids = Array.from({ length: 30 }, (_, i) => category + '-' + String(i + 1).padStart(2, '0'));
    assert.deepEqual(cards.map((card) => card.id), ids);
  }
});

test('every prompt offers three distinct choices with three distinct share results', () => {
  const unique = (strings: string[]) => new Set(strings.map((s) => s.toLowerCase().trim())).size;
  assert.equal(unique(challenges.map((card) => card.title)), 300);
  assert.equal(unique(challenges.map((card) => card.prompt)), 300);
  assert.equal(unique(challenges.map((card) => card.note)), 300);
  assert.equal(unique(challenges.flatMap((card) => card.results)), 900);
  assert.equal(unique(challenges.map((card) => card.choices.join('|'))), 300);
  for (const { id, choices, results, prompt, title, note, correct, category } of challenges) {
    for (const field of [title, prompt, ...choices, ...results, note]) {
      assert.ok(field.trim() && field === field.trim(), id);
    }
    assert.equal(choices.length, 3, id);
    assert.equal(unique(choices), 3, id);
    assert.equal(results.length, 3, id);
    assert.equal(unique(results), 3, id);
    if (category === 'hangul' || category === 'games') {
      assert.ok(correct === 0 || correct === 1 || correct === 2, id);
    } else {
      assert.equal(correct, undefined, id);
    }
  }
});

test('a choice maps to the intended result in the ending shot', () => {
  const shot = challenges.find((card) => card.id === 'stage-01');
  assert.ok(shot);
  assert.equal(shot.results[shot.choices.indexOf('Pull a teammate in')], 'Double act');
});

test('each graded choice matches its puzzle solution', () => {
  const solutions = {
    hangul: [
      '서울', '밥', '3', '산부', '달빛', 'ㅇ', '거', '꼬', 'ㅁㅈ', '나',
      '빵빵', '이스', 'Add a second upward stroke', '다리', '하', '미국', '누', '카 페', '봄', 'Fourth',
      '제주도', '고 노', '역', '토마토', '물', '3', '2번', '반', '닭', '한글',
    ],
    games: [
      'Blue', '해 별 달', '덕', '2', '3', 'D', 'Star', '5', 'K7S2', 'Jun',
      '3', 'Right', '3', 'C', 'Fruit', 'Up and left', '4', '00:55', '다 같이 응원해', 'Green',
      '3', '4', 'MIG', '6', 'Fourth', 'Pink', '19', '해', 'C', '234',
    ],
  };
  for (const [category, answers] of Object.entries(solutions)) {
    const cards = challenges.filter((card) => card.category === category);
    assert.deepEqual(cards.map((card) => card.choices[card.correct!]), answers);
  }
});

test('the palindrome puzzle offers exactly one reversible word', () => {
  const card = challenges.find((entry) => entry.id === 'hangul-24');
  assert.ok(card);
  const matches = card.choices.filter((word) => [...word].reverse().join('') === word);
  assert.deepEqual(matches, ['토마토']);
});
