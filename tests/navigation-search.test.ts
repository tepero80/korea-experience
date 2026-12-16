import assert from 'node:assert/strict';
import test from 'node:test';
import { filterLocalizedGuides } from '../components/localized/guide-filter';
import { findGuideMatches, indexGuides } from '../lib/guide-search';

const guides = [
  {
    slug: 'market',
    title: 'Food at Gwangjang Market',
    excerpt: 'Choose a lunch stall.',
    category: 'Food & Cafés',
    reviewed: true,
  },
  {
    slug: 'walk',
    title: 'Dadaepo Beach by Metro',
    excerpt: 'Walk the shore.',
    category: 'Places & Itineraries',
  },
];

test('a translated guide keeps English search terms, its review status and a single identity', () => {
  const title = '광장시장 먹거리';
  const index = indexGuides(guides, [{ slug: 'market', title, excerpt: '빈대떡과 만두' }]);
  for (const query of [title, '시장', '빈대떡', 'Gwangjang Market', 'lunch']) {
    const matches = findGuideMatches(index, query);
    assert.deepEqual(
      matches.map(({ slug }) => slug),
      ['market'],
      query,
    );
    assert.equal(matches[0].title, title);
    assert.equal(matches[0].reviewed, true);
  }
  assert.deepEqual(findGuideMatches(index, 'Dadaepo Beach'), [guides[1]]);
});

test('the localized title and summary match substrings without requiring spaces or Vietnamese accents', () => {
  for (const [title, query] of [
    ['広蔵市場で食べる', '市場'],
    ['在广藏市场吃饭', '市场'],
    ['在廣藏市場吃飯', '市場'],
    ['Ăn trưa ở chợ', 'an trua o cho'],
    ['Đi đường nào?', 'di duong'],
    ['Makanan di pasar', 'akanan'],
    ['ชิมอาหารที่ตลาดกวางจัง', 'ที่ตลาด'],
  ]) {
    const index = indexGuides(guides, [{ slug: 'market', title, excerpt: '' }]);
    assert.equal(findGuideMatches(index, query)[0]?.title, title, query);
  }
});

test('Japanese width variants find the same guide in the header and home filter', () => {
  const guide = {
    slug: 'walk',
    href: '/ja/blog/walk',
    title: 'ソウルのKTX',
    excerpt: 'バスで行く',
  };
  const index = indexGuides(guides, [guide]);
  for (const query of ['ＫＴＸ', 'ｿｳﾙ', 'ﾊﾞｽ', 'ハ\u3099ス']) {
    assert.deepEqual(
      findGuideMatches(index, query).map(({ slug }) => slug),
      ['walk'],
      query,
    );
    assert.deepEqual(filterLocalizedGuides([guide], query), [guide], query);
  }
  assert.deepEqual(findGuideMatches(index, 'ハ'), []);
  assert.deepEqual(filterLocalizedGuides([guide], 'ハ'), []);
});

test('full-width terms match English source tokens even without a translated guide', () => {
  const source = { ...guides[0], title: 'KTX tickets' };
  assert.deepEqual(findGuideMatches(indexGuides([source]), 'ＫＴＸ'), [source]);
});

test('an exact guide title outranks broad airport suggestions in either language', () => {
  const sourceTitle = 'Incheon Airport Baby Care Rooms: Find One in Your Terminal';
  const translatedTitle = 'Incheon Airport: ruang menyusui di terminal Anda';
  const index = indexGuides(
    [
      { ...guides[0], slug: 'incheon-terminal-flight-check', title: 'Incheon Airport terminals' },
      { ...guides[0], slug: 'baby-care', title: sourceTitle },
    ],
    [{ slug: 'baby-care', title: translatedTitle, excerpt: '' }],
  );
  for (const title of [sourceTitle, translatedTitle]) {
    assert.equal(findGuideMatches(index, title)[0]?.slug, 'baby-care');
  }
});

test('equally relevant titles favor the current edition without burying a better source match', () => {
  const candidates = [
    { ...guides[0], slug: 'route', title: 'Jongno and Gwangjang Market' },
    { ...guides[0], slug: 'market', title: 'Gwangjang Market: Find the food alley' },
  ];
  const index = indexGuides(candidates, [
    { slug: 'market', title: '광장시장 먹거리 골목', excerpt: '가게 고르기' },
  ]);
  assert.equal(findGuideMatches(index, 'Gwangjang Market')[0]?.slug, 'market');
  assert.equal(findGuideMatches(index, 'Jongno Gwangjang Market')[0]?.slug, 'route');
  assert.equal(findGuideMatches(indexGuides(candidates), 'Gwangjang Market')[0]?.slug, 'route');
});
