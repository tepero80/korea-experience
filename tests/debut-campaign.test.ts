import test from 'node:test';
import assert from 'node:assert/strict';
import { track } from '../lib/analytics';
import { analyticsEvent, socialLanding } from '../lib/analytics-policy';
import { debutLanding, debutLink } from '../lib/debut-campaign';
import { leaveByLanding } from '../lib/leave-by-campaign';
import { summarizeGrowth90 } from '../scripts/reporting/growth-90';
import type { ReportResult } from '../scripts/reporting/client';

const path = '/tools/kpop-stage-name';
const origin = 'https://koreaexperience.com';
const events = [
  'debut_start',
  'debut_complete',
  'debut_invite_open',
  'debut_join',
  'debut_copy',
  'debut_card',
  'debut_native',
];

test('only the exact quiz and the approved source, medium, campaign and format qualify', () => {
  for (const [source, medium, content] of [
    ['instagram', 'social', 'bio_directory'],
    ['pinterest', 'social', 'quiz_pin'],
    ['threads', 'social', 'quiz_thread'],
    ['youtube', 'social', 'shorts_profile'],
    ['tiktok', 'social', 'video_profile'],
    ['friend', 'referral', 'crew_invite'],
    ['direct', 'referral', 'short_code'],
  ] as const) {
    const url = new URL(debutLink(source));
    assert.equal(
      url.href,
      origin + path +
        `?utm_source=${source}&utm_medium=${medium}&utm_campaign=k_debut&utm_content=${content}`,
    );
    assert.deepEqual(debutLanding(path, url.search + '&extra=PRIVATE'), {
      campaign_source: source,
      campaign_medium: medium,
      campaign_name: 'k_debut',
      campaign_content: content,
    });
    assert.equal(socialLanding(url.search, content), undefined);
    assert.equal(leaveByLanding('/tools/leave-by', url.search), undefined);
    for (const other of ['/debut', '/tools/leave-by', '/ko' + path, path + '/other'])
      assert.equal(debutLanding(other, url.search), undefined);
    for (const [key, value] of url.searchParams) {
      const query = new URLSearchParams(url.search);
      query.append(key, value);
      assert.equal(debutLanding(path, query.toString()), undefined);
      query.delete(key);
      assert.equal(debutLanding(path, query.toString()), undefined);
      query.set(key, 'PRIVATE');
      assert.equal(debutLanding(path, query.toString()), undefined);
    }
  }
  const search = new URL(debutLink('instagram')).search;
  assert.equal(debutLanding(path, search + '&utm_term=PRIVATE'), undefined);
  for (const bad of ['leave_by', 'ke90'])
    assert.equal(debutLanding(path, search.replace('k_debut', bad)), undefined);
  for (const bad of ['constructor', 'threads'])
    assert.equal(debutLanding(path, search.replace('instagram', bad)), undefined);
});

test('quiz actions require consent and send only public page context', () => {
  const calls: unknown[][] = [];
  let preference: string | null = null;
  const location = new URL(origin + path + '?answer=PRIVATE#crew=PRIVATE');
  Object.assign(globalThis, {
    window: {
      location,
      localStorage: { getItem: () => preference },
      gtag: (...args: unknown[]) => calls.push(args),
    },
    document: { referrer: 'https://example.org/?id=PRIVATE#crew=PRIVATE' },
  });
  try {
    assert.equal(track('debut_start'), false);
    preference = 'essential';
    assert.equal(track('debut_start'), false);
    assert.equal(calls.length, 0);
    preference = 'accepted';
    for (const event of events) {
      assert.deepEqual(analyticsEvent(event, {}), {});
      const privateFields = { name: 'PRIVATE', answer: 'PRIVATE', crew: 'PRIVATE', id: 1 };
      assert.equal(track(event, privateFields), true);
    }
    assert.equal(track('debut_answer'), false);
    assert.deepEqual(
      calls,
      events.map((event) => [
        'event',
        event,
        { page_path: path, page_location: origin + path, page_referrer: 'https://example.org' },
      ]),
    );
  } finally {
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'document');
  }
});

const row = (dimensions: string[], measures = ['5', '2']) => ({
  dimensionValues: dimensions.map((value) => ({ value })),
  metricValues: measures.map((value) => ({ value })),
});
type Row = ReturnType<typeof row>;
const landing = row(['friend', 'referral', 'k_debut', 'crew_invite', path]);
const action = row(['koreaexperience.com', 'debut_join', path]);

function reports(landings: Row[], actions: Row[]): ReportResult[] {
  const report = (name: string, rows: Row[], dimensions: string[], metrics: string[]): ReportResult => ({
    name,
    status: 'observed',
    truncated: false,
    data: {
      dimensionHeaders: dimensions.map((name) => ({ name })),
      metricHeaders: metrics.map((name) => ({ name, type: 'TYPE_INTEGER' })),
      rows,
      rowCount: rows.length,
      metadata: { timeZone: 'Asia/Seoul' },
    },
  });
  return [
    report(
      'GA4 departure calculator landings',
      landings,
      [
        'sessionManualSource',
        'sessionManualMedium',
        'sessionManualCampaignName',
        'sessionManualAdContent',
        'landingPage',
      ],
      ['sessions', 'engagedSessions'],
    ),
    report(
      'GA4 public events',
      actions,
      ['hostName', 'eventName', 'pagePath'],
      ['eventCount', 'totalUsers'],
    ),
  ];
}

function summary(current: ReportResult[], at = '2026-12-27T11:55:00Z') {
  return summarizeGrowth90(new Date('2026-12-27T12:00:00Z'), {
    at,
    windows: { current: { startDate: '2026-11-27', endDate: '2026-12-24' } },
    periods: { current },
  });
}

test('tagged landings stay separate from quiz actions, calculator traffic and the visitor goal', () => {
  const landings = [
    landing,
    row(['instagram', 'social', 'k_debut', 'bio_directory', path]),
    row(['direct', 'referral', 'k_debut', 'short_code', path]),
    row(['threads', 'social', 'leave_by', 'flight_math', '/tools/leave-by']),
    row(['friend', 'referral', 'k_debut', 'crew_invite', '/tools']),
    row(['friend', 'social', 'k_debut', 'crew_invite', path]),
    row(['friend', 'referral', 'ke90', 'crew_invite', path]),
    row(['friend', 'referral', 'k_debut', 'PRIVATE', path]),
  ];
  const actions = [
    action,
    row(['koreaexperience.com', 'debut_copy', path], ['9', '3']),
    row(['preview.example', 'debut_join', path]),
    row(['koreaexperience.com', 'debut_join', path + '#crew=PRIVATE']),
    row(['koreaexperience.com', 'debut_join', '/ko' + path]),
    row(['koreaexperience.com', 'debut_PRIVATE', path]),
  ];
  const result = summary(reports(landings, actions));
  const current = result.acquisition.current;
  assert.deepEqual(current.debutArrivals, [
    { source: 'friend', content: 'crew_invite', sessions: 5, engaged: 2 },
    { source: 'instagram', content: 'bio_directory', sessions: 5, engaged: 2 },
    { source: 'direct', content: 'short_code', sessions: 5, engaged: 2 },
  ]);
  assert.deepEqual(current.toolArrivals, [
    { source: 'threads', content: 'flight_math', sessions: 5, engaged: 2 },
  ]);
  assert.equal(current.debutEvents?.debut_join, 5);
  assert.equal(current.debutEvents?.debut_copy, 9);
  assert.equal(current.debutEvents?.debut_complete, null);
  assert.equal(result.audience.actual, null);
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE/);
});

test('the date window, landing sessions and event counts are independently checked', () => {
  const mismatched = summary(reports([landing], [action]), '2026-12-26T11:55:00Z');
  assert.equal(mismatched.acquisition.current.debutArrivals, null);
  assert.equal(mismatched.acquisition.current.debutEvents, null);
  const actions = summary(reports([landing, landing], [action])).acquisition.current;
  assert.equal(actions.debutArrivals, null);
  assert.equal(actions.debutEvents?.debut_join, 5);
  const sessions = summary(reports([landing], [action, action])).acquisition.current;
  assert.equal(sessions.debutArrivals?.[0].sessions, 5);
  assert.equal(sessions.debutEvents, null);
});

test('absent, duplicate, malformed or restricted reports cannot establish quiz activity', () => {
  const unverified = (input: ReportResult[]) => {
    const current = summary(input).acquisition.current;
    assert.equal(current.debutArrivals, null);
    assert.equal(current.debutEvents, null);
  };
  const valid = reports([landing], [action]);
  unverified([]);
  unverified(reports([], []));
  unverified(reports([landing, landing], [action, action]));
  unverified([...valid, ...valid]);
  unverified(valid.map((r) => ({ ...r, status: 'unavailable' })));
  unverified(valid.map((r) => ({ ...r, truncated: true })));
  for (const fields of [
    { rowCount: 2 },
    { dimensionHeaders: [] },
    { metricHeaders: [] },
    { metadata: { timeZone: 'UTC' } },
    { metadata: { timeZone: 'Asia/Seoul', samplingMetadatas: [{}] } },
    { metadata: { timeZone: 'Asia/Seoul', subjectToThresholding: true } },
  ])
    unverified(valid.map((r) => ({ ...r, data: { ...r.data, ...fields } })));
  for (const measures of [['1', '2'], ['-1', '0'], ['1.2', '1'], ['1']]) {
    const metrics = row([], measures).metricValues;
    unverified(
      reports([{ ...landing, metricValues: metrics }], [{ ...action, metricValues: metrics }]),
    );
  }
});
