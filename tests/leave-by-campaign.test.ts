import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { leaveByLanding, leaveByLink } from '../lib/leave-by-campaign';
import { analyticsContext, analyticsEvent, socialLanding } from '../lib/analytics-policy';

test('only the approved public calculator handoffs can attribute a landing', () => {
  for (const [source, medium, content] of [
    ['shared', 'referral', 'group_card'],
    ['instagram', 'social', 'profile'],
    ['clock', 'referral', 'video_clock'],
    ['pinterest', 'social', 'flight_clock'],
    ['threads', 'social', 'flight_math'],
  ] as const) {
    const url = new URL(leaveByLink(source));
    assert.equal(url.origin + url.pathname, 'https://koreaexperience.com/tools/leave-by');
    assert.equal(url.hash, '');
    assert.deepEqual(leaveByLanding(url.pathname, url.search + '&extra=PRIVATE'), {
      campaign_name: 'leave_by',
      campaign_source: source,
      campaign_medium: medium,
      campaign_content: content,
    });
    assert.equal(socialLanding(url.search, content), undefined);
    assert.equal(leaveByLanding('/tools/itinerary', url.search), undefined);
    for (const [key] of url.searchParams) {
      const bad = new URLSearchParams(url.search);
      bad.append(key, 'PRIVATE');
      assert.equal(leaveByLanding(url.pathname, bad.toString()), undefined);
      bad.set(key, 'PRIVATE');
      assert.equal(leaveByLanding(url.pathname, bad.toString()), undefined);
    }
  }
  assert.equal(leaveByLanding('/tools/leave-by', '?utm_source=constructor'), undefined);
});

test('calculator measurement omits input and result values', () => {
  const ctx = analyticsContext('/tools/leave-by?time=PRIVATE#last-ride', '');
  assert.equal(ctx?.page_location, 'https://koreaexperience.com/tools/leave-by');
  for (const event of ['tool_start', 'tool_complete', 'tool_recalculate']) {
    assert.deepEqual(analyticsEvent(event, { tool: 'leave-by', departure: 'PRIVATE' }), {
      tool: 'leave-by',
    });
  }
  for (const event of [
    'home_leave_by',
    'guide_leave_by',
    'directory_leave_by',
    'leave_by_example',
  ]) {
    assert.deepEqual(analyticsEvent(event, { query: 'PRIVATE' }), {});
  }
});

test('the printed short address has a single same-site destination with no personal fields', () => {
  const target = new URL(leaveByLink('clock'));
  const lines = fs.readFileSync('public/_redirects', 'utf8').split(/\r?\n/);
  assert.deepEqual(lines.filter(line=>line.startsWith('/clock ')), [
    '/clock ' + target.pathname + target.search + ' 302',
  ]);
});
