import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterLocalizedGuides } from '../components/localized/guide-filter';
import { localizedMarkdownOnly } from '../components/localized/guide-mdx';
import { destinationCopy, LOCALIZED_DESTINATION_IDS } from '../data/localization/destinations';
import { homeGuides, uiCopy } from '../data/localization/ui';

test('localized home covers the thirteen featured guides and twelve destinations in every language', () => {
  for (const locale of ['ko', 'ja', 'zh-hans', 'zh-hant', 'vi', 'id', 'th'] as const) {
    assert.equal(homeGuides.length, 13);
    assert.equal(new Set(homeGuides.map(({ slug }) => slug)).size, 13);
    assert.ok(homeGuides.every(({ title }) => title[locale].trim()));
    assert.equal(LOCALIZED_DESTINATION_IDS.length, 12);
    assert.ok(LOCALIZED_DESTINATION_IDS.every((id) => destinationCopy[id][locale].intro.trim()));
    assert.ok(uiCopy[locale].searchLabel.trim());
  }
});

test('localized search finds continuous CJK and Thai, plus accented Vietnamese', () => {
  const entries = [
    { slug: 'train', href: '/ja/blog/train', title: '仁川空港からソウル', excerpt: '列車の乗り方' },
    { slug: 'temple', href: '/th/blog/temple', title: 'วัดพุลกุกซาในคยองจู', excerpt: 'การเดินทาง' },
    { slug: 'bus', href: '/vi/blog/bus', title: 'Xe buýt ở Hàn Quốc', excerpt: 'Cách mua vé' },
  ];
  assert.deepEqual(filterLocalizedGuides(entries, '仁川空港').map((entry) => entry.slug), ['train']);
  assert.deepEqual(filterLocalizedGuides(entries, 'พุลกุกซา').map((entry) => entry.slug), ['temple']);
  assert.deepEqual(filterLocalizedGuides(entries, 'xe buyt').map((entry) => entry.slug), ['bus']);
  assert.deepEqual(filterLocalizedGuides(entries, '仁川 列車').map((entry) => entry.slug), ['train']);
});

test('localized guide Markdown allows a literal photograph and rejects executable MDX', async () => {
  const { compileMDX } = await import('next-mdx-remote/rsc');
  const options = { blockJS: true, mdxOptions: { remarkPlugins: [localizedMarkdownOnly] } };
  const document = await compileMDX({ source: '## 사진\n\n<GuidePhoto id="airport-platform" caption="공항 표지판" />', options });
  assert.ok(document.content);
  await assert.rejects(compileMDX({ source: '# Guide\n\n{2 + 2}', options }), /Localized guides accept Markdown/);
  await assert.rejects(compileMDX({ source: '<GuidePhoto id={2 + 2} caption="Photo" />', options }), /literal id and caption/);
  await assert.rejects(compileMDX({ source: '![Photo](https://example.com/photo.webp)', options }), /reviewed media ID/);
});
