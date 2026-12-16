import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compileGuideContent } from '../components/MDXContent';
import { getLaunchGuides } from '../lib/posts';
import {
  placementFor,
  reviewPlacement,
  validateSchedule,
  type AdTrial,
  type Sponsor,
} from '../lib/placements';

const guide = { slug: 'a-guide', reviewed: true, indexable: true, readTime: '5 min read' };
const period = { start: '2027-01-01', end: '2027-01-14' };
const sponsor: Sponsor = {
  ...period,
  name: 'Example',
  headline: 'An example offer',
  description: 'Check terms.',
  cta: 'See terms',
  href: 'https://example.org/offers',
  slugs: ['a-guide'],
};
const trial: AdTrial = {
  ...period,
  mode: 'move',
  control: ['other-guide'],
  treatment: { 'a-guide': 'later-section' },
};

test('only explicitly reviewed long guides accept a single sponsor or one placement trial', () => {
  assert.equal(placementFor(guide, [], null), null);
  assert.equal(placementFor(guide, [sponsor], null)?.kind, 'sponsor');
  assert.equal(placementFor(guide, [], trial)?.kind, 'move');
  assert.equal(placementFor({ ...guide, slug: 'other-guide' }, [], trial), null);
  assert.throws(() => placementFor(guide, [sponsor], trial));
  assert.throws(() => placementFor({ ...guide, readTime: '3 min read' }, [sponsor], null));
  assert.throws(() => placementFor({ ...guide, reviewed: false }, [], trial));
  assert.throws(() => placementFor(guide, [{ ...sponsor, href: 'javascript:alert(1)' }], null));
  assert.throws(() => placementFor(guide, [], { ...trial, mode: 'second' }));
  assert.throws(() => placementFor(guide, [], { ...trial, end: trial.start }));
});

test('ad decisions require both samples, and a material loss in either task stops the trial', () => {
  const control = { pageViews: 1000, estimatedUsd: 1, readingRate: 0.4, completionRate: 0.6 };
  const variant = { ...control, estimatedUsd: 2 };
  const review = (days: number, data: typeof variant) =>
    reviewPlacement({ days, control, variant: data });
  assert.equal(review(13, variant), 'extend');
  assert.equal(review(14, { ...variant, pageViews: 999 }), 'extend');
  assert.equal(review(14, { ...variant, readingRate: 0.35 }), 'revert');
  assert.equal(review(14, { ...variant, completionRate: 0.53 }), 'revert');
  assert.equal(review(14, { ...variant, pageViews: 3000 }), 'keep-control');
  assert.equal(review(14, variant), 'review-winner');
  assert.equal(review(14, { ...variant, readingRate: NaN }), 'unverified');
});

test('an approved break renders exactly once before its section and never before the first answer', async () => {
  const article = '## Opening\n\nFirst answer.\n\n## Later section\n\nContinue.';
  const marker = {
    before: 'later-section',
    content: React.createElement('aside', null, 'Placement'),
  };
  const { content } = await compileGuideContent(article, marker);
  const html = renderToStaticMarkup(content);
  assert.equal(html.match(/<aside>Placement<\/aside>/g)?.length, 1);
  assert.ok(html.indexOf('First answer.') < html.indexOf('Placement'));
  assert.ok(html.indexOf('Placement') < html.indexOf('id="later-section"'));
  for (const before of ['opening', 'absent'])
    await assert.rejects(compileGuideContent(article, { ...marker, before }));
});

test('campaigns cannot silently refer to absent, sensitive or repeated guides', () => {
  const inventory = getLaunchGuides();
  for (const slugs of [
    ['not-a-real-guide'],
    ['emergency-ready-app-english-alerts-2026'],
    ['first-trip-to-korea-planning-guide', 'first-trip-to-korea-planning-guide'],
  ])
    assert.throws(() =>
      validateSchedule(inventory, { sponsors: [{ ...sponsor, slugs }], trial: null }),
    );
});
