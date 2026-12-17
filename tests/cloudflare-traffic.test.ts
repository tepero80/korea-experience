import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  collectTraffic,
  trafficWindows,
  readTraffic,
} from '../scripts/reporting/cloudflare-traffic';
import { summarizeGrowth90 } from '../scripts/reporting/growth-90';
import { reportingWindows } from '../scripts/reporting/report-policy';

const now = new Date('2026-12-17T16:05:00Z');
test('Cloudflare uses the GA4 acquisition dates before and after UTC midnight', () => {
  for (const instant of [now, new Date('2026-12-21T07:00:00Z')]) {
    const expected = reportingWindows(instant);
    assert.deepEqual(trafficWindows(instant).slice(-2), [
      { key: 'current28', ...expected.current },
      { key: 'previous28', ...expected.previous },
    ]);
  }
});
const auth = () => ({ account: 'a'.repeat(32), token: 'fixture-secret' });
const sample = { count: 32, sum: { visits: 13 }, avg: { sampleInterval: 2.4 } };
const zoneRow = { dimensions: { zoneTag: 'b'.repeat(32) } };
const zones = (origin = [zoneRow], documents = [zoneRow]) =>
  Response.json({ data: { viewer: { accounts: [{ origin, documents }] } } });
const lookup = (init?: RequestInit) =>
  String(init?.body).includes('origin:httpRequestsAdaptiveGroups');
const response = (row: unknown = sample) =>
  Response.json({
    data: {
      viewer: { accounts: [Object.fromEntries(trafficWindows(now).map((w) => [w.key, [row]]))] },
    },
  });

test('Korean days are half open and the browser and edge have independent aggregate queries', async () => {
  const queries: string[] = [];
  let zoneQuery = '';
  const result = await collectTraffic(now, auth, async (url, init) => {
    assert.equal(url, 'https://api.cloudflare.com/client/v4/graphql');
    assert.equal(init?.redirect, 'error');
    const query: string = JSON.parse(String(init?.body)).query;
    if (lookup(init)) {
      zoneQuery = query;
      return zones();
    }
    queries.push(query);
    return response();
  });
  assert.equal(queries.length, 2);
  assert.equal(zoneQuery.match(/httpRequestsAdaptiveGroups\(limit:2,/g)?.length, 2);
  assert.equal(zoneQuery.match(/clientRequestHTTPHost:"koreaexperience\.com"/g)?.length, 2);
  assert.equal(zoneQuery.match(/dimensions\{zoneTag\}/g)?.length, 2);
  assert.match(zoneQuery, /origin:[^}]*clientRequestPath:"\/api\/health"/);
  assert.match(
    zoneQuery,
    /documents:[^}]*cacheStatus:"dynamic",edgeResponseContentTypeName:"html"/,
  );
  assert.match(queries.join(' '), /userAgent_notlike:"%KoreaExperienceOwnerHealthCheck%"/);
  const web = queries.find((q) => q.includes('rumPageloadEventsAdaptiveGroups'))!;
  const edge = queries.find((q) => q.includes('httpRequestsAdaptiveGroups'))!;
  assert.match(web, /requestHost:"koreaexperience.com",bot:0/);
  assert.match(edge, /clientRequestHTTPHost:"koreaexperience.com"/);
  assert.equal(edge.match(/zoneTag:"b{32}"/g)?.length, 6);
  for (const filter of [
    'requestSource:"eyeball"',
    'clientRequestHTTPMethodName:"GET"',
    'edgeResponseContentTypeName:"html"',
    'edgeResponseStatus:200',
    'verifiedBotCategory:""',
    'userAgentBrowser_neq:"Unknown"',
    'Headless',
    'KoreaExperienceOwnerHealthCheck',
  ])
    assert.ok(edge.includes(filter), filter);
  for (const q of queries) {
    assert.doesNotMatch(
      q,
      /clientIP|clientRequestQuery|dimensions\s*\{|referer|\/community|\/saved/i,
    );
    assert.match(q, /datetime_geq:"2026-12-16T15:00:00Z",datetime_lt:"2026-12-17T15:00:00Z"/);
    assert.match(q, /\/ko\/blog\/%/);
    assert.match(q, /Path_notlike:"%\/tools\/itinerary%"/);
  }
  assert.match(web, /previous28:/);
  assert.doesNotMatch(edge, /previous28:/);
  assert.equal(result.ranges[0].startDate, '2026-12-18');
  assert.equal(result.ranges[0].browser?.visits, 13);
  assert.equal(result.ranges[0].browser?.sampleInterval, 2.4);
  assert.equal(result.ranges[0].server?.count, 32);
  assert.equal(result.ranges.at(-1)?.server, null);
  assert.equal(result.ranges.find((w) => w.key === 'week')?.endDate, '2026-12-14');
  assert.doesNotMatch(JSON.stringify(result), /fixture-secret|aaaaaaa|bbbbbbb/);
  const dashboard = summarizeGrowth90(now, { at: now.toISOString(), cloudflare: result });
  assert.deepEqual(dashboard.cloudflare, result);
  assert.equal(dashboard.audience.actual, null);
});

test('failed or partial providers remain unknown without losing an observed zero', async () => {
  const result = await collectTraffic(now, auth, async (_url, init) => {
    if (lookup(init)) return zones();
    if (String(init?.body).includes('httpRequestsAdaptiveGroups'))
      return Response.json({
        errors: [{ message: 'fixture-secret' }],
        data: { viewer: { accounts: [{ week: [sample] }] } },
      });
    return response({ count: 0, sum: { visits: 0 }, avg: { sampleInterval: 1 } });
  });
  assert.equal(result.ranges[0].browser?.count, 0);
  assert.equal(result.ranges[0].server, null);
  assert.equal(result.ranges.find((w) => w.key === 'week')?.server, null);
  assert.doesNotMatch(JSON.stringify(result), /fixture-secret/);
  for (const bad of [
    { ...sample, count: -5 },
    { ...sample, avg: {} },
    { ...sample, count: '32' },
    { ...sample, sum: { visits: 70 } },
  ]) {
    const r = await collectTraffic(now, auth, async () => response(bad));
    assert.equal(r.ranges[0].browser, null);
  }
  const unavailable = await collectTraffic(
    now,
    () => {
      throw Error('fixture-secret');
    },
    async () => {
      throw Error();
    },
  );
  assert.ok(unavailable.ranges.every((w) => !w.server && !w.browser));
  const asyncLogin = await collectTraffic(
    now,
    async () => auth(),
    async (_url, init) => (lookup(init) ? zones() : response()),
  );
  assert.equal(asyncLogin.ranges[0].server?.count, 32);
  for (const fetcher of [
    async () => new Response(null, { status: 403 }),
    async () => Response.json({}),
    async () => {
      throw Error('fixture-secret');
    },
  ]) {
    const r = await collectTraffic(now, auth, fetcher);
    assert.ok(r.ranges.every((w) => !w.browser && !w.server));
  }
});

test('multiple or mismatched zones never double-count a Pages request', async () => {
  const other = { dimensions: { zoneTag: 'c'.repeat(32) } };
  for (const reply of [
    () => zones([], [zoneRow]),
    () => zones([zoneRow, other]),
    () => zones([zoneRow], [other]),
    () => zones([zoneRow], [zoneRow, other]),
  ]) {
    let reads = 0;
    const report = await collectTraffic(now, auth, async (_url, init) => {
      if (lookup(init)) return reply();
      reads++;
      return response();
    });
    assert.equal(report.ranges[0].browser?.count, 32);
    assert.equal(report.ranges[0].server, null);
    assert.equal(reads, 1);
  }
});

test('offline data cannot substitute other scopes, dates or unsupported fields', async () => {
  const source = await collectTraffic(now, auth, async () => response());
  assert.equal(readTraffic({ ...source, hostname: 'other.example' }, now), null);
  assert.equal(readTraffic({ ...source, at: '2031-01-01T00:00:00.000Z' }, now), null);
  assert.equal(readTraffic({ ...source, timeZone: 'UTC' }, now), null);
  const copy = structuredClone(source);
  copy.ranges[0].endDate = '2020-02-02';
  assert.equal(readTraffic(copy, now), null);
  Object.assign(source.ranges[0].browser!, { token: 'fixture-secret' });
  assert.doesNotMatch(JSON.stringify(readTraffic(source, now)), /fixture-secret/);
});
