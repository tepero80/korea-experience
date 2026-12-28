import test from 'node:test';
import assert from 'node:assert/strict';
import { collectPulse } from '../scripts/reporting/sprint-pulse';

const now = new Date('2027-01-01T16:17:45Z');
const host = 'koreaexperience.com';
const auth = {
  ga: async () => 'fixture-secret',
  cloudflare: () => ({ account: 'a'.repeat(32), token: 'fixture-secret' }),
};
const zone = { dimensions: { zoneTag: 'b'.repeat(32) } };
const cf = (account: object) => Response.json({ data: { viewer: { accounts: [account] } } });
const row = (values: string[], counts: string[]) => ({
  dimensionValues: values.map((value) => ({ value })),
  metricValues: counts.map((value) => ({ value })),
});
const entries = {
  dateHour: [
    row(['2027010201'], ['500', '700']),
    row(['2027010200'], ['0', '0']),
    row(['2027010123'], ['13', '27']),
  ],
  sessionManualSource: [
    row(['instagram', 'social', 'ke31', 'stage-01--qr', '/play'], ['5', '3']),
    row(['instagram', 'social', 'ke31', 'PRIVATE', '/play'], ['7', '5']),
  ],
  hostName: [
    row([host, 'play_start', '/play'], ['4', '3']),
    row([host, 'play_complete', '/play'], ['0', '0']),
    row([host, 'debut_join', '/tools/kpop-stage-name'], ['7', '2']),
    row(['other.example', 'play_copy', '/play'], ['4', '2']),
    row([host, 'debut_join', '/play'], ['4', '2']),
    row([host, 'play_share', '/play#PRIVATE'], ['3', '1']),
  ],
};

function fixture(updates: Record<string, unknown> = {}, mismatchedZone = false) {
  const queries: string[] = [];
  const ga: { dateRanges: object[]; dimensionFilter: object; metrics: { name: string }[] }[] = [];
  const transport: typeof fetch = async (url, init) => {
    const body = JSON.parse(String(init?.body));
    if (url === 'https://api.cloudflare.com/client/v4/graphql') {
      const query: string = body.query;
      queries.push(query);
      if (query.includes('origin:')) return cf({ origin: [zone], documents: mismatchedZone ? [] : [zone] });
      const browser = query.includes('rumPageloadEventsAdaptiveGroups');
      const records = [...query.matchAll(/(\w+):\w+AdaptiveGroups\(limit:1,filter:\{datetime_geq:"([^"]+)"/g)]
        .map(([, key, from]) => {
          const at = Date.parse(from);
          const elapsed = (Date.parse('2027-01-01T15:00:00Z') - at) / 3600000;
          return [key, elapsed === 3 ? [] : [{
            count: browser ? 53 : 88,
            sum: { visits: 7 - elapsed },
            avg: { sampleInterval: browser ? 1.5 : 2 },
          }]];
        });
      return cf(Object.fromEntries(records));
    }
    if (!String(url).endsWith(':runReport')) throw Error('Unexpected request');
    ga.push(body);
    const rows = entries[body.dimensions[0].name as keyof typeof entries];
    return Response.json({
      rowCount: rows.length,
      rows,
      dimensionHeaders: body.dimensions,
      metricHeaders: body.metrics.map(({ name }: { name: string }) => ({ name, type: 'TYPE_INTEGER' })),
      metadata: { timeZone: 'Asia/Seoul' },
      ...updates,
    });
  };
  return { transport, ga, queries };
}

test('completed Cloudflare hours and provisional GA4 data use exact scope without exposing raw labels', async () => {
  const { transport, ga, queries } = fixture();
  const result = await collectPulse(now, { ...auth, transport });
  assert.equal(result.end, '2027-01-01T16:00:00.000Z');
  assert.equal(result.browserVisits, 7);
  assert.equal(result.browserViews, 53);
  assert.equal(result.serverHtml, 88);
  assert.equal(result.sampleInterval, 2);
  assert.deepEqual(result.priorVisits, [0, 1, 2, 3, null, 5, 6]);
  assert.equal(queries.length, 3);
  const zoneQuery = queries.find((q) => q.includes('origin:'))!;
  assert.match(zoneQuery, /clientRequestPath:"\/api\/health"/);
  assert.match(zoneQuery, /cacheStatus:"dynamic"/);
  const browser = queries.find((q) => q.includes('rumPageloadEventsAdaptiveGroups'))!;
  const edge = queries.find((q) => q.includes('zoneTag:"'))!;
  assert.equal(browser.match(/requestHost:"koreaexperience.com",bot:0/g)?.length, 8);
  assert.match(browser, /datetime_geq:"2027-01-01T08:00:00Z",datetime_lt:"2027-01-01T09:00:00Z"/);
  assert.match(edge, /zoneTag:"b{32}",clientRequestHTTPHost:"koreaexperience.com"/);
  for (const q of [browser, edge]) {
    assert.match(q, /"\/play"/);
    assert.match(q, /datetime_geq:"2027-01-01T15:00:00Z",datetime_lt:"2027-01-01T16:00:00Z"/);
    assert.doesNotMatch(q, /16:17|clientIP|referer|requestQuery/i);
  }
  assert.equal(ga.length, 3);
  for (const body of ga) {
    assert.deepEqual(body.dateRanges, [{ startDate: '2027-01-01', endDate: '2027-01-02' }]);
    assert.deepEqual(body.dimensionFilter, {
      filter: { fieldName: 'hostName', stringFilter: { matchType: 'EXACT', value: host, caseSensitive: false } },
    });
  }
  assert.deepEqual(ga[0].metrics, [{ name: 'totalUsers' }, { name: 'screenPageViews' }]);
  assert.deepEqual(result.gaHours, [
    { hour: '2027-01-01T23:00:00+09:00', users: 13, views: 27 },
    { hour: '2027-01-02T00:00:00+09:00', users: 0, views: 0 },
  ]);
  assert.deepEqual(result.actions, { play_start: 4, play_complete: 0, debut_join: 7 });
  assert.deepEqual(result.playArrivals, [
    { source: 'instagram', medium: 'social', content: 'stage-01--qr', sessions: 5, engaged: 3 },
  ]);
  assert.doesNotMatch(JSON.stringify(result), /fixture-secret|PRIVATE|aaaaaa|bbbbbb/);
});

test('mismatched zones and restricted GA4 counts never turn missing data into zeros', async () => {
  const { transport } = fixture({ metadata: { timeZone: 'Asia/Seoul', subjectToThresholding: true } }, true);
  const result = await collectPulse(now, { ...auth, transport });
  assert.equal(result.browserVisits, 7);
  assert.equal(result.serverHtml, null);
  assert.equal(result.sampleInterval, 1.5);
  assert.equal(result.gaHours, null);
  assert.equal(result.playArrivals, null);
  assert.equal(result.actions, null);
  const fail = () => { throw Error('fixture-secret'); };
  const offline = await collectPulse(now, { ga: fail, cloudflare: fail, transport: fail });
  assert.deepEqual(offline, {
    end: '2027-01-01T16:00:00.000Z', browserVisits: null, browserViews: null,
    serverHtml: null, sampleInterval: null, priorVisits: Array(7).fill(null),
    gaHours: null, playArrivals: null, actions: null,
  });
});

test('bad GA4 hour labels, repeated hours and invalid counts are unverified', async () => {
  for (const rows of [
    [row(['2027010300'], ['2', '3'])],
    [row(['2027010124'], ['2', '3'])],
    [row(['2027010100'], ['-2', '3'])],
    [entries.dateHour[1], entries.dateHour[1]],
    [],
  ]) {
    const { transport } = fixture({ rows, rowCount: rows.length });
    const result = await collectPulse(now, { ...auth, transport });
    assert.equal(result.gaHours, null);
    assert.equal(result.serverHtml, 88);
  }
});

test('a malformed GA4 response cannot hide validated traffic from other reports', async () => {
  const { transport } = fixture();
  const result = await collectPulse(now, {
    ...auth,
    transport: async (url, init) => {
      const body = JSON.parse(String(init?.body));
      if (body.dimensions?.[0].name === 'dateHour') return Response.json({ rows: {} });
      return transport(url, init);
    },
  });
  assert.equal(result.gaHours, null);
  assert.equal(result.serverHtml, 88);
  assert.equal(result.actions?.play_start, 4);
  assert.equal(result.playArrivals?.[0].engaged, 3);
});
