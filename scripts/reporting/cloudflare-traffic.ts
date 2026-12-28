import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { REPORTING_TARGETS } from './auth';
import { reportingWindows } from './report-policy';
import { TRANSLATED_LOCALES } from '../../lib/i18n';
import { analyticsZone, localDate, shiftDate } from './growth-goals';

const hostname = REPORTING_TARGETS.host;
const scopes = ['browser', 'server'] as const;
type Source = (typeof scopes)[number];
type Credentials = { account: string; token: string };
type Point = { count: number; visits: number | null; sampleInterval: number };
const count = (x: unknown): x is number => Number.isSafeInteger(x) && Number(x) >= 0;
const midnight = (day: string) =>
  new Date(day + 'T00:00:00+09:00').toISOString().slice(0, 19) + 'Z';

export function trafficWindows(now: Date) {
  const today = localDate(now, analyticsZone);
  const acquisition = reportingWindows(now);
  const window = (key: string, offset: number, length: number) => {
    const endDate = shiftDate(today, offset);
    return { key, startDate: shiftDate(endDate, 1 - length), endDate };
  };
  return [
    window('today', 0, 1),
    window('yesterday', -1, 1),
    window('settled', -4, 1),
    window('week', -4, 7),
    window('previousWeek', -11, 7),
    { key: 'current28', ...acquisition.current },
    { key: 'previous28', ...acquisition.previous },
  ];
}

function publicRoutes(path: 'requestPath' | 'clientRequestPath') {
  const roots = ['', ...TRANSLATED_LOCALES.map((l) => '/' + l)];
  const pages = roots.flatMap((r) => [r || '/', r + '/blog', r + '/tools', r + '/destinations']);
  pages.push('/about', '/privacy', '/editorial-policy', '/play');
  const groups = roots.flatMap((r) =>
    ['/blog/%', '/tools/%', '/destinations/%'].map((p) => `{${path}_like:"${r + p}"}`),
  );
  return `${path}_notlike:"%/tools/itinerary%",OR:[{${path}_in:${JSON.stringify(pages)}},${groups.join(',')}]`;
}

const reports = {
  browser: {
    dataset: 'rumPageloadEventsAdaptiveGroups',
    filters: `requestHost:"${hostname}",bot:0,${publicRoutes('requestPath')}`,
    fields: 'count sum{visits} avg{sampleInterval}',
  },
  server: {
    dataset: 'httpRequestsAdaptiveGroups',
    filters: `clientRequestHTTPHost:"${hostname}",requestSource:"eyeball",clientRequestHTTPMethodName:"GET",edgeResponseContentTypeName:"html",edgeResponseStatus:200,verifiedBotCategory:"",userAgentBrowser_neq:"Unknown",AND:[{userAgent_notlike:"%Headless%"},{userAgent_notlike:"%KoreaExperienceOwnerHealthCheck%"}],${publicRoutes('clientRequestPath')}`,
    fields: 'count avg{sampleInterval}',
  },
};

// The edge dataset retains 32 days. Never label a truncated window as the prior 28 days.
function supported(source: Source, key: string) {
  return source === 'browser' || key !== 'previous28';
}

async function wrangler(): Promise<Credentials> {
  const run = async (...args: string[]) => {
    const { stdout } = await promisify(execFile)(
      process.execPath,
      ['workers/community/node_modules/wrangler/bin/wrangler.js', ...args, '--json'],
      { encoding: 'utf8', timeout: 15000 },
    );
    return JSON.parse(stdout);
  };
  const { accounts } = await run('whoami');
  if (!Array.isArray(accounts) || accounts.length !== 1)
    throw Error('Reporting account unavailable.');
  return { account: accounts[0].id, token: (await run('auth', 'token')).token };
}

function point(source: Source, item: Partial<Point> | undefined): Point | null {
  const interval = item?.sampleInterval;
  if (
    !count(item?.count) ||
    typeof interval !== 'number' ||
    !Number.isFinite(interval) ||
    interval < 1
  )
    return null;
  const visits = source === 'browser' ? item.visits : null;
  if (source === 'browser' && (!count(visits) || visits > item.count)) return null;
  return { count: item.count, visits: visits ?? null, sampleInterval: interval };
}

async function queryAccount(auth: Credentials, transport: typeof fetch, selections: string) {
  const query = `{viewer{accounts(filter:{accountTag:"${auth.account}"}){${selections}}}}`;
  const r = await transport('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + auth.token },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({ query }),
  });
  if (!r.ok) return null;
  const data = await r.json();
  const accounts = data?.data?.viewer?.accounts;
  if (data?.errors != null && (!Array.isArray(data.errors) || data.errors.length)) return null;
  if (!Array.isArray(accounts) || accounts.length !== 1) return null;
  return accounts[0];
}

type Interval = { key: string; from: string; until: string };
type CredentialsProvider = () => Credentials | Promise<Credentials>;

async function readSource(
  now: Date,
  windows: Interval[],
  source: Source,
  auth: Credentials,
  transport: typeof fetch,
) {
  const { dataset, filters, fields } = reports[source];
  let scope = filters;
  if (source === 'server') {
    // Pages and the public zone can both report one GET under the same hostname.
    // Only the public zone handles the production health Worker and dynamic HTML.
    const today = localDate(now, analyticsZone);
    const end = midnight(today);
    const start = midnight(shiftDate(today, -7));
    const identify = (extra: string) =>
      `${dataset}(limit:2,filter:{datetime_geq:"${start}",datetime_lt:"${end}",clientRequestHTTPHost:"${hostname}",requestSource:"eyeball",edgeResponseStatus:200,clientRequestHTTPMethodName:"GET",${extra}}){dimensions{zoneTag}}`;
    const zones = await queryAccount(
      auth,
      transport,
      `origin:${identify('clientRequestPath:"/api/health"')} documents:${identify('cacheStatus:"dynamic",edgeResponseContentTypeName:"html"')}`,
    );
    const singleZone = (rows: { dimensions: { zoneTag?: string } }[]) =>
      Array.isArray(rows) && rows.length === 1 ? rows[0]?.dimensions?.zoneTag : null;
    const zone = singleZone(zones?.origin);
    if (
      typeof zone !== 'string' ||
      !/^[a-f0-9]{32}$/.test(zone) ||
      zone !== singleZone(zones?.documents)
    )
      return null;
    scope = `zoneTag:"${zone}",${filters}`;
  }
  const selections = windows.flatMap(({ key, from, until }) => {
    if (!supported(source, key) || from >= until) return [];
    return [
      `${key}:${dataset}(limit:1,filter:{datetime_geq:"${from}",datetime_lt:"${until}",${scope}}){${fields}}`,
    ];
  });
  return queryAccount(auth, transport, selections.join(' '));
}

function makeTraffic(now: Date, get: (source: Source, key: string) => Point | null) {
  return {
    scope: 'public-zone-v1' as const,
    hostname,
    timeZone: analyticsZone,
    at: now.toISOString(),
    ranges: trafficWindows(now).map((w) => ({
      ...w,
      browser: get('browser', w.key),
      server: supported('server', w.key) ? get('server', w.key) : null,
    })),
  };
}

async function collectPoints(
  now: Date,
  windows: Record<Source, Interval[]>,
  credentials: CredentialsProvider,
  transport: typeof fetch,
) {
  let auth: Credentials;
  try {
    auth = await credentials();
    if (
      typeof auth.account !== 'string' ||
      !/^[a-f0-9]{32}$/.test(auth.account) ||
      typeof auth.token !== 'string' ||
      !auth.token
    )
      throw Error();
  } catch {
    return () => null;
  }
  const [browser, server] = await Promise.all(
    scopes.map((s) => readSource(now, windows[s], s, auth, transport).catch(() => null)),
  );
  return (source: Source, key: string) => {
    const rows = (source === 'browser' ? browser : server)?.[key];
    if (!Array.isArray(rows) || rows.length !== 1) return null;
    const row = rows[0];
    return point(source, {
      count: row?.count,
      visits: row?.sum?.visits,
      sampleInterval: row?.avg?.sampleInterval,
    });
  };
}

export async function collectTraffic(
  now: Date,
  credentials: CredentialsProvider = wrangler,
  transport: typeof fetch = fetch,
) {
  const windows = trafficWindows(now).map(({ key, startDate, endDate }) => ({
    key,
    from: midnight(startDate),
    until: key === 'today' ? now.toISOString().slice(0, 19) + 'Z' : midnight(shiftDate(endDate, 1)),
  }));
  const get = await collectPoints(now, { browser: windows, server: windows }, credentials, transport);
  return makeTraffic(now, get);
}

export async function collectHourlyTraffic(
  now: Date,
  credentials: CredentialsProvider = wrangler,
  transport: typeof fetch = fetch,
) {
  // Korean local hour boundaries are whole UTC hours. Use half-open, completed blocks.
  const hour = 3_600_000;
  const end = Math.floor(now.getTime() / hour) * hour;
  const boundary = (offset: number) => new Date(end + offset * hour).toISOString().slice(0, 19) + 'Z';
  const windows = Array.from({ length: 8 }, (_, i) => ({
    key: 'hour' + i, from: boundary(i - 8), until: boundary(i - 7),
  }));
  const get = await collectPoints(
    now,
    { browser: windows, server: windows.slice(-1) },
    credentials,
    transport,
  );
  const latest = windows.at(-1)!.key;
  const browser = get('browser', latest);
  const server = get('server', latest);
  const samples = [browser, server].flatMap((point) => point ? [point.sampleInterval] : []);
  return {
    end: new Date(end).toISOString(),
    browserVisits: browser?.visits ?? null,
    browserViews: browser?.count ?? null,
    serverHtml: server?.count ?? null,
    sampleInterval: samples.length ? Math.max(...samples) : null,
    priorVisits: windows.slice(0, -1).map(({ key }) => get('browser', key)?.visits ?? null),
  };
}

export type Traffic = ReturnType<typeof makeTraffic>;
export function readTraffic(value: unknown, now: Date): Traffic | null {
  const x = value as Traffic;
  if (
    x?.scope !== 'public-zone-v1' ||
    x.hostname !== hostname ||
    x.timeZone !== analyticsZone ||
    typeof x.at !== 'string'
  )
    return null;
  const observed = new Date(x.at);
  if (!Number.isFinite(observed.getTime()) || observed > now || observed.toISOString() !== x.at)
    return null;
  const windows = trafficWindows(observed);
  if (
    !Array.isArray(x.ranges) ||
    x.ranges.length !== windows.length ||
    windows.some((w, i) => {
      const row = x.ranges[i];
      return row?.key !== w.key || row.startDate !== w.startDate || row.endDate !== w.endDate;
    })
  )
    return null;
  return makeTraffic(observed, (source, key) =>
    point(source, x.ranges.find((w) => w.key === key)?.[source] ?? undefined),
  );
}
