import test from 'node:test';
import assert from 'node:assert/strict';
import {
  comparePass,
  calculateBudget,
  airportOptions,
  preparationChecklist,
} from '../lib/travel-tools';
import {
  assessRetirement,
  hasCompleteRetirementReview,
  unaccountedLaunchGuides,
  type RetirementEvidence,
} from '../lib/retirement';
import { internalGuideLinks } from '../lib/content-links';
import { findGuideMatches, indexGuides } from '../lib/guide-search';

test('guide search favors a relevant complete match but keeps partial lookup available', () => {
  const index = indexGuides([
    {
      slug: 'partial',
      title: 'Train museum',
      excerpt: 'Indoor exhibitions.',
      category: 'Culture & Events',
      reviewed: true,
    },
    {
      slug: 'complete',
      title: 'Bring your luggage on a train',
      excerpt: 'Check the locker and rack options.',
      category: 'Airports & Transport',
      content: 'Carry a folding bicycle in the appropriate bag.',
    },
  ]);
  assert.deepEqual(
    findGuideMatches(index, 'train bicycle').map((guide) => guide.slug),
    ['complete', 'partial'],
  );
  assert.equal(findGuideMatches(index, 'lugg')[0]?.slug, 'complete');
  assert.deepEqual(findGuideMatches(index, '??'), []);
});

test('regional landmark and terminal searches only suggest relevant next steps', () => {
  const guide = (slug: string, title: string) => ({ slug, title, excerpt: '', category: 'Places & Itineraries', reviewed: true });
  const index = indexGuides([
    guide('mokpo-marine-cable-car-boarding-without-a-car', 'Mokpo marine cable car'),
    guide('mokpo-modern-history-museum-harbor-weather-plan', 'A weather alternative in Mokpo'),
    guide('seoraksan-cable-car', 'Seoraksan cable car boarding'),
    guide('sokcho-intercity-vs-express-bus-terminal', 'Which bus terminal in Sokcho?'),
    guide('sokcho-market-gaetbae-abai-village-walk', 'Sokcho market and Abai Village walk'),
    guide('incheon-terminal-flight-check', 'Incheon airport terminal'),
    guide('airport-limousine-bus-vs-arex-express-train', 'Incheon Airport to Seoul by Bus or Train'),
    guide('gwangmyeong-station-to-incheon-airport-bus-6770', 'Bus 6770 from Gwangmyeong Station to Incheon Airport'),
    guide('andong-wolyeonggyo-evening-walk', 'Wolyeonggyo Bridge in Andong'),
    guide('andong-station-and-bus-terminal-to-downtown', 'Get to central Andong'),
    guide('insadong-evening-walk', 'An evening walk in Insadong'),
  ]);

  for (const [query, expected] of [
    ['mokpo marine cable car boarding', ['mokpo-marine-cable-car-boarding-without-a-car', 'mokpo-modern-history-museum-harbor-weather-plan']],
    ['sokcho bus terminal', ['sokcho-intercity-vs-express-bus-terminal', 'sokcho-market-gaetbae-abai-village-walk']],
    ['andong wolyeonggyo evening walk', ['andong-wolyeonggyo-evening-walk', 'andong-station-and-bus-terminal-to-downtown']],
    ['gwangmyeong station to incheon airport bus 6770', ['gwangmyeong-station-to-incheon-airport-bus-6770', 'incheon-terminal-flight-check']],
  ] as const) {
    assert.deepEqual(findGuideMatches(index, query).map(({ slug }) => slug), expected);
  }
});

test('link audit distinguishes relative guide links from another site’s blog path', () => {
  assert.deepEqual(
    internalGuideLinks(
      '[one](/blog/good-guide#section) [external](https://example.com/blog/missing-guide) <a href="https://koreaexperience.com/blog/another-guide">next</a>',
    ),
    ['good-guide', 'another-guide'],
  );
});
test('pass comparison rounds to an available service-day product and adds the new card exactly once', () => {
  const r = comparePass({
    days: 4,
    journeys: 12,
    averageFare: 1550,
    needsCard: true,
    uncoveredCost: 9000,
  });
  assert.equal(r.pass.days, 5);
  assert.equal(r.passCost, 18000);
  assert.equal(r.passTripTotal, 27000);
  assert.equal(r.regularTripTotal, 27600);
  assert.equal(r.saving, 600);
  assert.equal(r.breakEvenJourneys, 12);
  assert.throws(() =>
    comparePass({ days: 8, journeys: 1, averageFare: 1, needsCard: false, uncoveredCost: 0 }),
  );
});
test('budget separates room nights from people days and rounds contingency upward', () => {
  const r = calculateBudget({
    days: 7,
    nights: 6,
    travelers: 2,
    rooms: 1,
    roomNight: 120000,
    foodDay: 35000,
    transportDay: 10000,
    activitiesDay: 20000,
    oneOff: 100000,
    bufferPercent: 15,
  });
  assert.equal(r.accommodation, 720000);
  assert.equal(r.food, 490000);
  assert.equal(r.subtotal, 1830000);
  assert.equal(r.total, 2104500);
  assert.equal(r.perPerson, 1052250);
  assert.throws(() => calculateBudget({ days: NaN } as any));
});
test('late airport planning prioritizes a fallback without asserting a service has ended', () => {
  const r = airportOptions({
    terminal: 'T2',
    readyTime: '23:10',
    area: 'hongdae',
    people: 4,
    bags: 4,
    stepFree: true,
  });
  assert.equal(r.options[0].id, 'taxi');
  assert.equal(r.capacity, true);
  assert.match(r.notes.join(' '), /not a claim/);
  assert.match(r.notes.join(' '), /does not guarantee/);
  const evening = airportOptions({
    ...r.assumptions,
    readyTime: '22:05',
    people: 2,
    bags: 1,
    stepFree: false,
  });
  assert.equal(evening.options[0].id, 'rail');
  assert.equal(evening.overnight, false);
});
test('month and accessibility conditions add relevant checklist tasks', () => {
  const r = preparationChecklist(12, { children: true, dietary: false, accessibility: true });
  assert.equal(r.season, 'winter');
  assert.ok(r.items.some((x) => x.id === 'winter'));
  assert.ok(r.items.some((x) => x.id === 'accessibility'));
  assert.ok(!r.items.some((x) => x.id === 'dietary'));
});
const unindexed: RetirementEvidence = {
  ageDays: 130,
  indexed: false,
  intentionalNoindex: false,
  seasonalValue: false,
  technicalIssue: false,
  recentClicks: 0,
  saves: 0,
  backlinks: 0,
  journeyRole: false,
  useful: true,
};

test('recorded retirement can shrink the launch while new articles cannot hide an accidental loss', () => {
  const initial = [
    { id: 'a', slug: 'original-a' },
    { id: 'b', slug: 'original-b' },
  ];
  const live = [initial[0], { id: 'new', slug: 'new-guide' }];
  assert.deepEqual(unaccountedLaunchGuides(initial, live, []), [initial[1]]);
  assert.deepEqual(unaccountedLaunchGuides(initial, live, ['original-b']), []);
  assert.deepEqual(
    unaccountedLaunchGuides(initial, [...live, { id: 'wrong', slug: 'original-b' }], []),
    [initial[1]],
  );
});
test('unknown evidence protects content; a useful guide gets one improvement cycle', () => {
  assert.equal(assessRetirement({ ...unindexed, backlinks: null }).action, 'hold');
  assert.equal(assessRetirement(unindexed).action, 'improve');
  assert.equal(assessRetirement({ ...unindexed, improvedAtDaysAgo: 15 }).action, 'observe');
  assert.equal(assessRetirement({ ...unindexed, improvedAtDaysAgo: 29 }).action, 'retire');
  assert.equal(assessRetirement({ ...unindexed, seasonalValue: true }).action, 'keep');
  assert.equal(assessRetirement({ ...unindexed, duplicateTarget: 'equivalent' }).action, 'merge');
});
test('a duplicate still gets the full 28 days after an improvement before a merge', () => {
  const duplicate = { ...unindexed, duplicateTarget: 'equivalent' };
  assert.equal(assessRetirement({ ...duplicate, improvedAtDaysAgo: 27 }).action, 'observe');
  assert.equal(assessRetirement({ ...duplicate, improvedAtDaysAgo: 28 }).action, 'merge');
});
test('medical scope decisions record unknown indexing without weakening ordinary indexing reviews', () => {
  const record = {
    slug: 'medical-example',
    action: 'removed' as const,
    reason: 'Procedure promotion is outside the publication scope',
    decidedAt: '2026-10-31',
    evidence: {
      publicationDate: '2026-01-01',
      reviewedAt: '2026-10-31',
      indexingStatus: 'unavailable',
      usageChecked: true,
      linksChecked: true,
      seasonalChecked: true,
    },
  };
  assert.equal(hasCompleteRetirementReview(record), false);
  assert.equal(
    hasCompleteRetirementReview({ ...record, reviewBasis: 'medical-editorial-scope' }),
    true,
  );
  assert.equal(
    hasCompleteRetirementReview({
      ...record,
      reviewBasis: 'medical-editorial-scope',
      evidence: { ...record.evidence, linksChecked: false },
    }),
    false,
  );
});
