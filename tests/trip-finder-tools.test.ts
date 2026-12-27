import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Tools from '../app/(english)/tools/page';
import TravelTool from '../components/site/TravelTool';
import { finderGuideText } from '../components/localized-tools/finder-guide';

test('the English tools directory offers the finder and practical planners outside the quiz archive', () => {
  const [directory] = renderToStaticMarkup(createElement(Tools)).split('<details');
  for (const slug of [
    'trip-finder',
    'leave-by',
    'kpop-stage-name',
    'korean-name',
    'korean-food-quiz',
    'korean-city-quiz',
    'korean-typing-test',
    'convenience-store-meals',
    'trip-budget',
    'itinerary',
    'packing-checklist',
    'airport-transfer',
    'transit-pass',
    'rainy-day',
  ]) {
    assert.ok(directory.includes(`href="/tools/${slug}"`), slug);
  }
});

test('the checklist explains what a recipient gets before sharing', () => {
  const html = renderToStaticMarkup(
    createElement(TravelTool, {
      slug: 'packing-checklist',
      title: 'Checklist',
      description: 'Prepare for a trip.',
      places: [],
    }),
  );
  assert.ok(html.includes('Share a fresh checklist'));
  assert.ok(html.includes('Your checkmarks stay private.'));
});

test('a preview outing can show its draft locally without offering it for distribution', () => {
  const source = { title: 'Market guide', answer: 'Market stop' };
  const draft = { status: 'draft', title: '미공개 가이드', excerpt: '검토 중인 요약' } as const;
  const approved = { ...draft, status: 'approved' } as const;
  assert.deepEqual(finderGuideText('ko', source, draft, true), {
    native: true,
    title: draft.title,
    answer: draft.excerpt,
    canShare: false,
  });
  // Preview also permits obsolete translations that still carry the approved label.
  assert.equal(finderGuideText('ko', source, approved, true).canShare, false);
  assert.equal(finderGuideText('ko', source, draft, false).canShare, false);
  assert.equal(finderGuideText('ko', source, approved, false).canShare, true);
  assert.deepEqual(finderGuideText('ko', source, null, false), {
    ...source,
    native: false,
    canShare: true,
  });
});
