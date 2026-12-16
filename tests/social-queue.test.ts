import assert from 'node:assert/strict';
import test from 'node:test';
import socialHistory from '../data/social-history.json';
import { editorialFor, retirementFor } from '../lib/editorial';
import { activeCampaigns, socialQueue, type SocialEntry } from '../lib/social-queue';
import { summarizeGrowth90 } from '../scripts/reporting/growth-90';

const entry: SocialEntry = {
  slug: 'guide',
  contentId: 'replacement',
  version: 2,
  day: '2026-12-20',
  expires: '2026-12-21',
  approved: true,
  rightsApproved: true,
  heroMediaId: 'hero',
  pinterest: 'Pin the route.',
  instagram: 'Find the route.',
  threads: 'Share the route.',
};

test('empty and titleless queues support scheduling ahead through the last Korean day', () => {
  const titleless: typeof socialQueue = [entry];
  assert.deepEqual(activeCampaigns([]), []);
  assert.deepEqual(activeCampaigns(titleless, new Date('2026-12-16')), [entry]);
  assert.deepEqual(activeCampaigns(titleless, new Date('2026-12-21T14:59:59.999Z')), [entry]);
  assert.deepEqual(activeCampaigns(titleless, new Date('2026-12-21T15:00:00Z')), []);
});

test('an expired first edition cannot mask a replacement for the same guide', () => {
  const old = { ...entry, day: '2026-12-17', expires: '2026-12-18', contentId: 'old', version: 1 };
  const current = activeCampaigns([old, entry], new Date('2026-12-18T15:00:00Z'));
  assert.deepEqual(current, [entry]);
});

test('invalid posting dates and expiry dates cannot disappear during filtering', () => {
  for (const patch of [
    { day: '2026-02-29' },
    { expires: '2026-02-30' },
    { expires: 'n/a' },
    { expires: entry.day },
  ])
    assert.throws(
      () => activeCampaigns([{ ...entry, ...patch }], new Date('2026-12-16')),
      /posting day and expiry/,
    );
});

test('approved queue keys stay tied to one public guide in the attribution history', () => {
  const history: Record<string, string> = socialHistory;
  for (const [key, slug] of Object.entries(history)) {
    assert.match(key, /^[a-z0-9-]{1,64}$/);
    assert.match(slug, /^[a-z0-9-]+$/);
    assert.ok(editorialFor(slug) || retirementFor(slug), 'Unknown social guide: ' + slug);
  }
  for (const { contentId, slug, approved, rightsApproved } of socialQueue) {
    if (approved && rightsApproved)
      assert.equal(
        history[contentId],
        slug,
        'Register the approved key in data/social-history.json: ' + contentId,
      );
  }
});

test('both reporting periods keep approved keys after rotation and exclude unknown traffic', (t) => {
  const saved = socialQueue.splice(0);
  t.after(() => {
    socialQueue.push(...saved);
  });
  const row = (content: string, source = 'instagram', campaign = 'ke90') => ({
    dimensionValues: [campaign, source, content].map((value) => ({ value })),
    metricValues: [{ value: '5' }, { value: '3' }],
  });
  const report = {
    name: 'GA4 social campaign landings',
    status: 'observed' as const,
    data: {
      metadata: { timeZone: 'Asia/Seoul' },
      rows: [
        row('winter-seoul'),
        row('unknown-key'),
        row('constructor'),
        row('winter-seoul', 'other'),
        row('winter-seoul', 'instagram', 'other'),
      ],
    },
  };
  const now = new Date('2027-03-20T08:00:00Z');
  const { acquisition } = summarizeGrowth90(now, {
    at: now.toISOString(),
    periods: { current: [report], previous: [report] },
  });
  for (const period of [acquisition.current, acquisition.previous])
    assert.deepEqual(period.socialRows, [
      { source: 'instagram', content: 'winter-seoul', sessions: 5, engaged: 3 },
    ]);
});
