import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Tools from '../app/(english)/tools/page';
import TravelTool from '../components/site/TravelTool';

test('the English tools directory offers the finder and practical planners outside the quiz archive', () => {
  const [directory] = renderToStaticMarkup(createElement(Tools)).split('<details');
  for (const slug of [
    'trip-finder',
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
