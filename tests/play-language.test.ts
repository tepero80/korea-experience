import assert from 'node:assert/strict';
import test from 'node:test';
import { loaders, translate } from '../lib/play/words';
import { categories, challenges } from '../lib/play/catalog';

const expectedIds = categories.flatMap(category => ['01', '02', '03'].map(n => `${category}-${n}`));

for (const locale of ['ja', 'es', 'id', 'th'] as const) {
  test(`${locale} has three complete, distinct cards per category`, async () => {
    const { cards } = await loaders[locale]();
    assert.deepEqual(Object.keys(cards).sort(), [...expectedIds].sort());
    const translated = expectedIds.map(id => {
      const source = challenges.find(card => card.id === id);
      assert.ok(source, id);
      assert.equal(cards[id].length, 9, id);
      for (const text of cards[id]) assert.ok(text.trim() && text.trim() === text, id);
      const card = translate(source, cards);
      assert.notEqual(card.prompt, source.prompt, id);
      assert.notEqual(card.note, source.note, id);
      assert.equal(new Set(card.choices).size, 3, id);
      assert.equal(new Set(card.results).size, 3, id);
      return card;
    });
    for (const field of ['title', 'prompt', 'note'] as const) {
      assert.equal(new Set(translated.map(card => card[field])).size, 30, field);
    }
  });

  test(`${locale} keeps the Korean nicknames in the original choice order`, async () => {
    const { cards } = await loaders[locale]();
    assert.deepEqual(cards['name-01'].slice(5, 8), ['달 · Dal', '별 · Byeol', '구름 · Gureum']);
    assert.deepEqual(cards['name-02'].slice(2, 8), [
      '루 · ru', '나 · na', '린 · rin', '하루 · Haru', '하나 · Hana', '하린 · Harin',
    ]);
    assert.deepEqual(cards['name-03'].slice(5, 8), ['복숭아 · Boksunga', '꿀 · Kkul', '밤 · Bam']);
  });

  test(`${locale} preserves the graded answers in the Korean and brain games`, async () => {
    const { cards } = await loaders[locale]();
    const blue = { ja: '青', es: 'Azul', id: 'Biru', th: 'สีน้ำเงิน' };
    const answers = {
      'hangul-01': '서울', 'hangul-02': '밥', 'hangul-03': '3',
      'games-01': blue[locale], 'games-02': '해 별 달', 'games-03': '덕',
    };
    for (const [id, answer] of Object.entries(answers)) {
      const source = challenges.find(card => card.id === id);
      assert.ok(source, id);
      const translated = translate(source, cards);
      if (id !== 'games-01') assert.deepEqual(translated.choices, source.choices, id);
      assert.equal(translated.choices[translated.correct!], answer, id);
    }
  });
}
