import { gaRows, periodPerformance } from './period-performance';
import { readTraffic, type Traffic } from './cloudflare-traffic';
import { REPORTING_TARGETS } from './auth';
import { reportingWindows } from './report-policy';
import { isSocialSource, socialCampaign } from '../../lib/social-link';
import { LEAVE_BY_CAMPAIGN, LEAVE_BY_PATH, leaveBySources } from '../../lib/leave-by-campaign';
import { DEBUT_CAMPAIGN, DEBUT_EVENTS, DEBUT_PATH, debutSources } from '../../lib/debut-campaign';
import { PLAY_CAMPAIGN, PLAY_EVENTS, isPlaySource } from '../../lib/play/campaign';
import socialHistory from '../../data/social-history.json';
import {
  adsenseReport,
  deliveryMetrics,
  gaReport,
  type ReportResult,
  type WindowDates,
} from './client';
import {
  adsZone,
  analyticsZone,
  datesEnding,
  eligibleAudienceMetadata,
  localDate,
  numberFromProvider,
  revenueForDays,
  shiftDate,
} from './growth-goals';

import {periodStart,periodEnd,visitorGoal,milestones,campaignDay,totalDays} from './sprint-plan';
export {periodStart,periodEnd};
const campaignMetric = 'totalUsers';

function endDate(now: Date, zone: string) {
  const last = shiftDate(localDate(now, zone), -4);
  return last < periodEnd ? last : periodEnd;
}

function range(endDate: string, length: number) {
  return { startDate: shiftDate(endDate, 1 - length), endDate };
}

const finalSettlementDate = shiftDate(periodEnd, 4);

function provisionalDates(now: Date) {
  return datesEnding(localDate(now, analyticsZone), 4).filter(
    (date) => date >= periodStart && date <= periodEnd,
  );
}

function campaignDates(now: Date) {
  const end = endDate(now, analyticsZone);
  return datesEnding(end, Math.max(28, campaignDay(end)));
}

export async function observeGrowth90(
  now: Date,
  tokens: { ga?: string; ads?: string },
  transport: typeof fetch = fetch,
) {
  const dates = campaignDates(now);
  const ga = { startDate: dates[0], endDate: dates.at(-1)! };
  const ads = range(endDate(now, adsZone), 30);
  const pending = provisionalDates(now);
  const provisional = pending.length ? { startDate: pending[0], endDate: pending.at(-1)! } : null;
  const [ga4, visitors, adsense, delivery, recent] = await Promise.all([
    gaReport(
      'Campaign daily GA4 page views',
      ga,
      ['date'],
      ['screenPageViews'],
      tokens.ga,
      transport,
    ),
    gaReport('Campaign daily GA4 visitors', ga, ['date'], [campaignMetric], tokens.ga, transport),
    adsenseReport('Campaign AdSense daily revenue', ads, 'day', tokens.ads, transport),
    adsenseReport('Campaign AdSense delivery', ads, 'delivery', tokens.ads, transport),
    provisional &&
      gaReport(
        'Provisional daily GA4 visitors',
        provisional,
        ['date'],
        [campaignMetric],
        tokens.ga,
        transport,
      ),
  ]);
  return {
    ga4: { window: ga, hostname: REPORTING_TARGETS.host, report: ga4 },
    visitors: { window: ga, hostname: REPORTING_TARGETS.host, report: visitors },
    ...(provisional && recent
      ? { provisionalVisitors: { window: provisional, hostname: REPORTING_TARGETS.host, report: recent } }
      : {}),
    adsense: { window: ads, report: adsense },
    delivery: { window: ads, report: delivery },
  };
}

type GrowthReports = Awaited<ReturnType<typeof observeGrowth90>>;
type Metrics = {
  at?: string;
  cloudflare?: Traffic;
  growthReports?: Partial<GrowthReports>;
  periods?: Record<string, ReportResult[]>;
  windows?: Record<string, WindowDates>;
};
type AdsValue = { estimatedUsd: number; pageViews: number };
type AdsPeriod = WindowDates &
  AdsValue & {
    requests?: number;
    matched?: number;
    impressions?: number;
    activeViewPercent?: number;
  };
type Channel = { channel: string; sessions: number; engagedSessions: number };
type Search = { clicks: number; impressions: number; position?: number };
type Manual = {
  ga4?: {
    observedAt: string;
    hostname: string;
    timeZone: string;
    days?: { date: string; activeUsers?: number; pageViews?: number }[];
    channels?: WindowDates & { rows: Channel[] };
  };
  gsc?: WindowDates & Search & { site: string; observedAt: string; timeZone: string };
  adsense?: {
    observedAt: string;
    domain: string;
    timeZone: string;
    currency: string;
    period?: AdsPeriod;
    days?: (AdsValue & { date: string })[];
  };
  direct?: WindowDates & {
    observedAt: string;
    earned: { advertiserId: string; earnedKrw: number; status: string }[];
  };
  fx?: { date: string; source: string; krwPerUsd: number };
};

function validDate(value: string) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    shiftDate(value, 0) === value
  );
}

function captured(at: string | undefined, now: Date): at is string {
  return (
    typeof at === 'string' &&
    /^\d{4}-\d\d-\d\dT.*Z$/.test(at) &&
    validDate(at.slice(0, 10)) &&
    Date.parse(at) <= now.getTime()
  );
}

function count(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function searchTotals(row?: Search) {
  if (!row || !count(row.clicks) || !count(row.impressions)) return null;
  return {
    clicks: row.clicks,
    impressions: row.impressions,
    ctrPercent: row.impressions ? (100 * row.clicks) / row.impressions : null,
    position: Number.isFinite(row.position) ? row.position : null,
  };
}

const channelGroups = new Set([
  'Affiliates',
  'AI Assistant',
  'Audio',
  'Cross-network',
  'Direct',
  'Display',
  'Email',
  'Mobile Push Notifications',
  'Organic Search',
  'Organic Shopping',
  'Organic Social',
  'Organic Video',
  'Paid Other',
  'Paid Search',
  'Paid Shopping',
  'Paid Social',
  'Paid Video',
  'Referral',
  'SMS',
  'Unassigned',
  'Video',
]);

function channelTotals(rows?: Channel[]) {
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.some(
      (row) =>
        !channelGroups.has(row?.channel) ||
        !count(row.sessions) ||
        !count(row.engagedSessions) ||
        row.engagedSessions > row.sessions,
    ) ||
    new Set(rows.map((r) => r.channel)).size !== rows.length
  )
    return null;
  return rows
    .map(({ channel, sessions, engagedSessions }) => ({ channel, sessions, engagedSessions }))
    .sort((a, b) => b.sessions - a.sessions);
}

export const toolLandingDimensions = [
  'sessionManualSource',
  'sessionManualMedium',
  'sessionManualCampaignName',
  'sessionManualAdContent',
  'landingPage',
];
export const toolLandingMetrics = ['sessions', 'engagedSessions'];

export function countRows(data: ReportResult['data'], dimensions: string[], metrics: string[]) {
  if (!eligibleReportMetadata(data?.metadata) || !count(data?.rowCount)) return null;
  const rows = gaRows(data, dimensions, metrics);
  if (
    !rows ||
    !dimensions.every((name, i) => data?.dimensionHeaders[i]?.name === name) ||
    !metrics.every(
      (name, i) =>
        data?.metricHeaders[i]?.name === name && data?.metricHeaders[i]?.type === 'TYPE_INTEGER',
    ) ||
    !rows.every(
      (row): row is Required<typeof row> =>
        Array.isArray(row?.dimensionValues) &&
        row.dimensionValues.length === dimensions.length &&
        Array.isArray(row.metricValues) &&
        row.metricValues.length === metrics.length,
    )
  )
    return null;
  return rows;
}

function taggedArrivals<T extends object>(
  rows: ReturnType<typeof countRows>,
  targetPath: string,
  targetCampaign: string,
  identify: (source: string, medium: string, content: string) => T | null,
) {
  if (!rows) return null;
  const arrivals = new Map<string, T & { sessions: number; engaged: number }>();
  for (const row of rows) {
    const [source, medium, campaign, content, path] = row.dimensionValues.map((x) => x?.value);
    if (
      path !== targetPath ||
      campaign !== targetCampaign ||
      typeof source !== 'string' ||
      typeof medium !== 'string' ||
      typeof content !== 'string'
    )
      continue;
    const entry = identify(source, medium, content);
    if (!entry) continue;
    const key = [source, medium, content].join('/');
    const sessions = numberFromProvider(row.metricValues[0]?.value, true);
    const engaged = numberFromProvider(row.metricValues[1]?.value, true);
    if (sessions === null || engaged === null || engaged > sessions || arrivals.has(key))
      return null;
    arrivals.set(key, { ...entry, sessions, engaged });
  }
  return arrivals.size ? [...arrivals.values()] : null;
}

function toolLinks(sources: Record<string, { content: string; medium: string }>) {
  return (source: string, medium: string, content: string) => {
    if (!Object.hasOwn(sources, source)) return null;
    const spec = sources[source];
    return spec.content === content && spec.medium === medium ? { source, content } : null;
  };
}

function eventCounts(rows: ReturnType<typeof countRows>, targetPath: string, names: readonly string[]) {
  if (!rows) return null;
  const counts = new Map<string, number | null>(names.map((event) => [event, null]));
  for (const row of rows) {
    const [host, event, path] = row.dimensionValues.map((x) => x?.value);
    if (host !== REPORTING_TARGETS.host || path !== targetPath || !counts.has(event)) continue;
    const events = numberFromProvider(row.metricValues[0]?.value, true);
    const users = numberFromProvider(row.metricValues[1]?.value, true);
    if (events === null || users === null || users > events || counts.get(event) !== null)
      return null;
    counts.set(event, events);
  }
  return [...counts.values()].some((value) => value !== null) ? Object.fromEntries(counts) : null;
}

export function experimentActivity(
  landings: ReturnType<typeof countRows>,
  events: ReportResult['data'],
) {
  const rows = countRows(events, ['hostName', 'eventName', 'pagePath'], ['eventCount', 'totalUsers']);
  return {
    debutArrivals: taggedArrivals(landings, DEBUT_PATH, DEBUT_CAMPAIGN, toolLinks(debutSources)),
    debutEvents: eventCounts(rows, DEBUT_PATH, DEBUT_EVENTS),
    playArrivals: taggedArrivals(landings, '/play', PLAY_CAMPAIGN, (source, medium, content) =>
      isPlaySource(source, medium, content) ? { source, medium, content } : null,
    ),
    playEvents: eventCounts(rows, '/play', PLAY_EVENTS),
  };
}

function acquisition(metrics: Metrics, key: 'current' | 'previous', capturedAt: Date | null) {
  const reports = metrics.periods?.[key];
  const window = metrics.windows?.[key];
  const get = (name: string) => {
    const matches = Array.isArray(reports) ? reports.filter((r) => r?.name === name) : [];
    const [report] = matches;
    if (
      matches.length === 1 &&
      report.status === 'observed' &&
      (report.truncated === undefined || report.truncated === false)
    )
      return report.data;
  };
  const expected = capturedAt && reportingWindows(capturedAt)[key];
  const dated =
    expected && window?.startDate === expected.startDate && window.endDate === expected.endDate;
  const productionLandingRows = countRows(
    get('GA4 departure calculator landings'),
    toolLandingDimensions,
    toolLandingMetrics,
  );
  const search = get('GSC site totals');
  const ga = get('GA4 acquisition channels');
  const channels =
    eligibleAudienceMetadata(ga?.metadata) && Array.isArray(ga?.rows)
      ? channelTotals(
          ga.rows.map(
            (row: { dimensionValues: { value: string }[]; metricValues: { value: string }[] }) => ({
              channel: row.dimensionValues?.[0]?.value,
              sessions: numberFromProvider(row.metricValues?.[0]?.value, true) ?? NaN,
              engagedSessions: numberFromProvider(row.metricValues?.[1]?.value, true) ?? NaN,
            }),
          ),
        )
      : null;
  const social = get('GA4 social campaign landings');
  const socialRows =
    eligibleAudienceMetadata(social?.metadata) && Array.isArray(social?.rows)
      ? social.rows.flatMap(
          (row: { dimensionValues: { value: string }[]; metricValues: { value: string }[] }) => {
            const [name, source, content] = (row.dimensionValues ?? []).map((item) => item.value);
            if (
              name !== socialCampaign ||
              !isSocialSource(source) ||
              typeof content !== 'string' ||
              !Object.hasOwn(socialHistory, content)
            )
              return [];
            const sessions = numberFromProvider(row.metricValues?.[0]?.value, true);
            const engaged = numberFromProvider(row.metricValues?.[1]?.value, true);
            return sessions === null || engaged === null || engaged > sessions
              ? []
              : [{ source, content, sessions, engaged }];
          },
        )
      : null;
  return {
    window: window ?? null,
    search: searchTotals(search?.rows?.[0]),
    channels,
    socialRows,
    toolArrivals: taggedArrivals(
      productionLandingRows,
      LEAVE_BY_PATH,
      LEAVE_BY_CAMPAIGN,
      toolLinks(leaveBySources),
    ),
    ...experimentActivity(dated ? productionLandingRows : null, dated ? get('GA4 public events') : undefined),
    ...periodPerformance(get, window),
  };
}

function observedRange(range: WindowDates | undefined, observedAt: Date | null, zone: string) {
  if (
    !range ||
    !observedAt ||
    !validDate(range.startDate) ||
    !validDate(range.endDate) ||
    range.startDate > range.endDate ||
    range.endDate > localDate(observedAt, zone)
  )
    return null;
  return {
    startDate: range.startDate,
    endDate: range.endDate,
    observedAt: observedAt.toISOString(),
  };
}

function operationsSummary(input: unknown, now: Date) {
  const ledger = input as {
    at: string;
    periodStart: string;
    periodEnd: string;
    newGuides: number;
    improvedGuides: number;
    updatedThisWeek: number;
    updatesRemainingThisWeek: number;
    socialPosts: number;
    socialScheduled: number;
    socialAwaitingVerification: number;
    submittedUrls: number;
    indexedSubmittedUrls: number;
    indexingAsOf: string;
  };
  if (
    !captured(ledger?.at, now) ||
    ledger.periodStart !== periodStart ||
    ledger.periodEnd !== periodEnd
  )
    return null;
  const indexingAsOf =
    validDate(ledger.indexingAsOf) &&
    ledger.indexingAsOf <= localDate(new Date(ledger.at), analyticsZone)
      ? ledger.indexingAsOf
      : null;
  const submittedUrls = count(ledger.submittedUrls) ? ledger.submittedUrls : null;
  return {
    at: ledger.at,
    newGuides: count(ledger.newGuides) ? ledger.newGuides : null,
    improvedGuides: count(ledger.improvedGuides) ? ledger.improvedGuides : null,
    updatedThisWeek: count(ledger.updatedThisWeek) ? ledger.updatedThisWeek : null,
    updatesRemainingThisWeek: count(ledger.updatesRemainingThisWeek)
      ? ledger.updatesRemainingThisWeek
      : null,
    socialPosts: count(ledger.socialPosts) ? ledger.socialPosts : null,
    socialScheduled: count(ledger.socialScheduled) ? ledger.socialScheduled : null,
    socialAwaitingVerification: count(ledger.socialAwaitingVerification)
      ? ledger.socialAwaitingVerification
      : null,
    submittedUrls,
    indexingAsOf,
    indexedSubmittedUrls:
      indexingAsOf &&
      submittedUrls !== null &&
      count(ledger.indexedSubmittedUrls) &&
      ledger.indexedSubmittedUrls <= submittedUrls
        ? ledger.indexedSubmittedUrls
        : null,
  };
}

function validAds(row: AdsValue) {
  return Number.isFinite(row?.estimatedUsd) && row.estimatedUsd >= 0 && count(row.pageViews);
}

function daysMap<T extends { date: string }>(
  rows: T[] | undefined,
  latest: string,
  valid: (row: T) => boolean,
) {
  if (!Array.isArray(rows) || !rows.length) return null;
  const result = new Map<string, T>();
  for (const row of rows) {
    if (!validDate(row?.date) || row.date > latest || result.has(row.date) || !valid(row))
      return null;
    result.set(row.date, row);
  }
  return result;
}

const absentOrEmpty = (value: unknown) =>
  value === undefined || (Array.isArray(value) && value.length === 0);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export function eligibleReportMetadata(meta: unknown) {
  if (!isRecord(meta)) return false;
  const restrictions = meta.schemaRestrictionResponse;
  return (
    eligibleAudienceMetadata(meta) &&
    (meta.subjectToThresholding === undefined || meta.subjectToThresholding === false) &&
    (meta.dataLossFromOtherRow === undefined || meta.dataLossFromOtherRow === false) &&
    (meta.emptyReason === undefined || meta.emptyReason === '') &&
    absentOrEmpty(meta.samplingMetadatas) &&
    absentOrEmpty(meta.dataTruncationReasons) &&
    (restrictions === undefined ||
      (isRecord(restrictions) && absentOrEmpty(restrictions.activeMetricRestrictions)))
  );
}

function dailyCounts(
  dates: string[],
  series: GrowthReports['ga4'] | undefined,
  metric: 'totalUsers' | 'screenPageViews',
) {
  const report = series?.report;
  const data = report?.data;
  if (
    series?.hostname !== REPORTING_TARGETS.host ||
    series.window?.startDate !== dates[0] ||
    series.window.endDate !== dates.at(-1) ||
    report?.status !== 'observed' ||
    (report.truncated !== undefined && report.truncated !== false) ||
    !eligibleReportMetadata(data?.metadata) ||
    data?.dimensionHeaders?.[0]?.name !== 'date' ||
    data?.metricHeaders?.[0]?.name !== metric ||
    !count(data?.rowCount)
  )
    return null;
  const rows = gaRows(data, ['date'], [metric]);
  const type = data?.metricHeaders?.[0]?.type;
  if (!rows || (type !== undefined && type !== 'TYPE_INTEGER')) return null;
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (
      !Array.isArray(row?.dimensionValues) ||
      row.dimensionValues.length !== 1 ||
      !Array.isArray(row.metricValues) ||
      row.metricValues.length !== 1
    )
      return null;
    const raw = row.dimensionValues[0]?.value;
    const value = numberFromProvider(row.metricValues[0]?.value, true);
    if (typeof raw !== 'string' || !/^\d{8}$/.test(raw) || value === null) return null;
    const date = raw.slice(0, 4) + '-' + raw.slice(4, 6) + '-' + raw.slice(6);
    if (!dates.includes(date) || counts.has(date)) return null;
    counts.set(date, value);
  }
  return counts;
}

function audienceWeek(end: string, values: Map<string, number>) {
  const known = datesEnding(end, 7).flatMap((date) =>
    values.has(date) ? [values.get(date)!] : [],
  );
  return {
    ...range(end, 7),
    observedDays: known.length,
    average: known.length === 7 ? known.reduce((a, b) => a + b, 0) / 7 : null,
  };
}

function trend(end: string, values: Map<string, number>) {
  const week = audienceWeek(end, values);
  const previousWeek = audienceWeek(shiftDate(end, -7), values);
  return {
    ...week,
    latest: values.get(end) ?? null,
    previousWeek,
    changePercent:
      week.average !== null && previousWeek.average
        ? (100 * (week.average - previousWeek.average)) / previousWeek.average
        : null,
  };
}

function adPeriod(
  end: string,
  rows: Map<string, AdsValue>,
  totals?: { cells?: { value?: string }[] } | null,
): AdsPeriod | null {
  let estimatedUsd = 0,
    pageViews = 0;
  for (const date of datesEnding(end, 30)) {
    const row = rows.get(date);
    if (!row) return null;
    estimatedUsd += row.estimatedUsd;
    pageViews += row.pageViews;
  }
  // AdSense rounds each daily USD value separately from the period total.
  if (totals !== undefined) {
    const cells = totals?.cells;
    if (!Array.isArray(cells)) return null;
    const periodUsd = numberFromProvider(cells[2]?.value);
    if (periodUsd === null || numberFromProvider(cells[3]?.value, true) !== pageViews) return null;
    estimatedUsd = periodUsd;
  }
  return { ...range(end, 30), estimatedUsd, pageViews };
}

function manualReports(now: Date, manual: Manual) {
  const { ga4, adsense, gsc } = manual;
  const gaAt =
    ga4 &&
    captured(ga4.observedAt, now) &&
    ga4.hostname === REPORTING_TARGETS.host &&
    ga4.timeZone === analyticsZone
      ? new Date(ga4.observedAt)
      : null;
  const adsAt =
    adsense &&
    captured(adsense.observedAt, now) &&
    adsense.domain === REPORTING_TARGETS.host &&
    adsense.timeZone === adsZone &&
    adsense.currency === 'USD'
      ? new Date(adsense.observedAt)
      : null;
  const ga =
    gaAt &&
    daysMap(
      ga4?.days,
      localDate(gaAt, analyticsZone),
      (row) => count(row.pageViews) || count(row.activeUsers),
    );
  const ads = adsAt && daysMap(adsense?.days, localDate(adsAt, adsZone), validAds);
  const period = adsense?.period;
  const validPeriod =
    adsAt &&
    period &&
    validDate(period.endDate) &&
    period.endDate <= localDate(adsAt, adsZone) &&
    period.startDate === shiftDate(period.endDate, -29) &&
    validAds(period);
  const gaValues = new Map<string, number>();
  const users = new Map<string, number>();
  for (const [date, row] of ga ?? []) {
    if (count(row.pageViews)) gaValues.set(date, row.pageViews);
    if (count(row.activeUsers)) users.set(date, row.activeUsers);
  }
  const adsValues = new Map<string, AdsValue>(ads);
  const gaLast = [...(ga?.keys() ?? [])].sort().at(-1);
  const adsLast = validPeriod ? period.endDate : [...adsValues.keys()].sort().at(-1);
  const recent = gaLast ? audienceWeek(gaLast, gaValues) : null;
  const total = validPeriod ? period : adsLast ? adPeriod(adsLast, adsValues) : null;
  const state = (
    provided: boolean,
    at: Date | null,
    zone: string,
    last?: string,
    complete?: boolean,
  ) => {
    if (!provided) return 'unavailable';
    if (!at || !last) return 'invalid';
    if (!complete) return 'partial';
    if (last > endDate(at, zone)) return 'provisional';
    return last < endDate(now, zone) ? 'stale' : 'eligible';
  };
  const capturedThrough = gaAt ? endDate(gaAt, analyticsZone) : '';
  const eligible = new Map([...gaValues].filter(([date]) => date <= capturedThrough));
  const adsEnd = endDate(now, adsZone);
  const gscAt =
    gsc &&
    gsc.site === REPORTING_TARGETS.site &&
    gsc.timeZone === adsZone &&
    captured(gsc.observedAt, now)
      ? new Date(gsc.observedAt)
      : null;
  const searchWindow = observedRange(gsc, gscAt, adsZone);
  const search = searchTotals(gsc);
  const channelWindow = observedRange(ga4?.channels, gaAt, analyticsZone);
  const rows = channelTotals(ga4?.channels?.rows);
  return {
    eligible,
    ads:
      adsAt && adsEnd <= endDate(adsAt, adsZone)
        ? validPeriod && period.endDate === adsEnd
          ? period
          : adPeriod(adsEnd, adsValues)
        : null,
    summary: {
      gsc: searchWindow && search ? { ...searchWindow, ...search } : null,
      channels: channelWindow && rows ? { ...channelWindow, rows } : null,
      ga4: {
        observedAt: gaAt?.toISOString() ?? null,
        status: state(
          !!ga4 && (!ga || gaValues.size > 0),
          gaAt,
          analyticsZone,
          gaLast,
          recent?.average != null,
        ),
        startDate: recent?.startDate ?? null,
        endDate: recent?.endDate ?? null,
        average: recent?.average ?? null,
        activeUsersAverage: gaLast ? audienceWeek(gaLast, users).average : null,
      },
      adsense: {
        observedAt: adsAt?.toISOString() ?? null,
        status: state(!!adsense, adsAt, adsZone, adsLast, !!total),
        startDate: total?.startDate ?? null,
        endDate: adsLast ?? null,
        estimatedUsd: total?.estimatedUsd ?? null,
        pageViews: total?.pageViews ?? null,
        requests: count(total?.requests) ? total.requests : null,
        matched:
          count(total?.matched) && count(total?.requests) && total.matched <= total.requests
            ? total.matched
            : null,
        impressions: count(total?.impressions) ? total.impressions : null,
        activeViewPercent: percent(total?.activeViewPercent),
      },
    },
  };
}

function percent(value: number | undefined) {
  return value !== undefined && Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;
}

function deliveryDetails(report?: ReportResult) {
  const data = report?.data;
  if (
    report?.status !== 'observed' ||
    report.truncated ||
    data?.rows?.length !== 1 ||
    data.headers?.map((h: { name: string }) => h.name).join() !==
      ['DOMAIN_NAME', ...deliveryMetrics].join()
  )
    return null;
  const cells = data.rows[0].cells;
  if (cells?.[0]?.value !== REPORTING_TARGETS.host) return null;
  const requests = numberFromProvider(cells[1]?.value, true);
  const matched = numberFromProvider(cells[2]?.value, true);
  const impressions = numberFromProvider(cells[3]?.value, true);
  const view = numberFromProvider(cells[4]?.value);
  return {
    source: 'api',
    requests,
    matched,
    impressions,
    coveragePercent: requests && matched !== null ? percent((matched / requests) * 100) : null,
    activeViewPercent: view === null ? null : percent(view * 100),
  };
}

function score(actual: number | null, goal: number, pending = false) {
  let status: string;
  if (pending) status = 'pending';
  else if (actual === null) status = 'unknown';
  else status = actual >= goal ? 'reached' : 'below';
  return {
    actual,
    goal,
    gap: actual === null ? null : Math.max(0, goal - actual),
    status,
  };
}

function earnedRevenue(now: Date, direct: Manual['direct'], end: string) {
  const unavailable = {
    observedAt: null,
    earnedKrw: { actual: null },
    advertisers: { actual: null },
  };
  if (
    !direct ||
    !captured(direct.observedAt, now) ||
    direct.endDate !== end ||
    direct.startDate !== shiftDate(end, -29) ||
    localDate(new Date(direct.observedAt), adsZone) <= end ||
    !Array.isArray(direct.earned)
  )
    return unavailable;
  const advertisers = new Set<string>();
  let total = 0;
  for (const row of direct.earned) {
    if (row?.status !== 'confirmed-earned') continue;
    const id = typeof row.advertiserId === 'string' ? row.advertiserId.trim().toLowerCase() : '';
    if (!id || advertisers.has(id) || !count(row.earnedKrw) || !row.earnedKrw) return unavailable;
    advertisers.add(id);
    total += row.earnedKrw;
  }
  return advertisers.size
    ? {
        observedAt: direct.observedAt,
        earnedKrw: { actual: total },
        advertisers: { actual: advertisers.size },
      }
    : unavailable;
}

export function summarizeGrowth90(now: Date, metrics: Metrics, input?: unknown, ledger?: unknown) {
  const manual = (input ?? {}) as Manual;
  const browser = manualReports(now, manual);
  const metricsAt = captured(metrics.at, now) ? metrics.at : null;
  const capturedAt = metricsAt ? new Date(metricsAt) : null;
  const api = capturedAt ? metrics.growthReports : undefined;
  const dates = campaignDates(now);
  const gaEnd = dates.at(-1)!,
    adsEnd = endDate(now, adsZone);
  const ads = api?.adsense;
  const adsSettled = capturedAt && adsEnd <= endDate(capturedAt, adsZone);
  const sameMonth = (window?: WindowDates) =>
    adsSettled && window?.endDate === adsEnd && window.startDate === shiftDate(adsEnd, -29);
  const gaSettled = capturedAt && gaEnd <= endDate(capturedAt, analyticsZone);
  const useAds = ads?.report?.status === 'observed' && sameMonth(ads.window);
  const visitors = gaSettled ? dailyCounts(dates, api?.visitors, campaignMetric) : null;
  const daily = visitors ?? new Map<string, number>();
  const today = localDate(now, analyticsZone);
  const eligibleDates = dates.filter((date) => date >= periodStart);
  const missingDates = eligibleDates.filter((date) => !daily.has(date));
  const settled = eligibleDates.flatMap((date) =>
    daily.has(date) ? [{ date, actual: daily.get(date)! }] : [],
  );
  const peak = settled.reduce<(typeof settled)[number] | null>(
    (best, item) => (!best || item.actual > best.actual ? item : best),
    null,
  );
  const firstObservedReach = settled.find((item) => item.actual >= visitorGoal) ?? null;
  const firstReached =
    firstObservedReach && !missingDates.some((date) => date < firstObservedReach.date)
      ? firstObservedReach
      : null;
  const pending = provisionalDates(now);
  const recent =
    pending.length && capturedAt && localDate(capturedAt, analyticsZone) === today
      ? dailyCounts(pending, api?.provisionalVisitors, campaignMetric)
      : null;
  const week = trend(gaEnd, daily);
  const prelaunch = gaEnd < periodStart;
  const latest = prelaunch ? null : week.latest;
  const dailyScore = { date: gaEnd, ...score(latest, visitorGoal, prelaunch) };
  const sustained = { ...range(gaEnd, 7), ...score(week.average, visitorGoal) };
  const intervals = totalDays - campaignDay(gaEnd);
  const audience = {
    metric: campaignMetric,
    hostname: REPORTING_TARGETS.host,
    timeZone: analyticsZone,
    ...week,
    ...dailyScore,
    latest,
    prelaunchBaseline: prelaunch ? { date: gaEnd, actual: week.latest } : null,
    daily: dailyScore,
    sustained,
    firstReached,
    firstObservedReach,
    peak,
    settledDays: settled,
    peakGap: peak ? Math.max(0, visitorGoal - peak.actual) : null,
    missingDates,
    provisional: pending.map((date) => ({ date, actual: recent?.get(date) ?? null })),
    dailyMultiplierNeeded:
      !firstObservedReach && latest && intervals > 0 && today <= periodEnd
        ? (visitorGoal / latest) ** (1 / intervals)
        : null,
    source: visitors?.size ? 'api' : 'unavailable',
  };
  const final =
    gaEnd === periodEnd
      ? { daily: dailyScore, sustained }
      : {
          daily: { date: periodEnd, ...score(null, visitorGoal, true) },
          sustained: { ...range(periodEnd, 7), ...score(null, visitorGoal, true) },
        };
  // Never fill holes in an observed API series with browser rows.
  const apiViews = gaSettled ? dailyCounts(dates, api?.ga4, 'screenPageViews') : null;
  const views =
    api?.ga4?.report?.status === 'observed'
      ? (apiViews ?? new Map<string, number>())
      : browser.eligible;
  const pageViews = {
    metric: 'screenPageViews',
    source: apiViews?.size ? 'api' : views.size ? 'browser' : 'unavailable',
    ...trend(gaEnd, views),
  };
  const amount = useAds
    ? adPeriod(
        adsEnd,
        new Map(
          revenueForDays(datesEnding(adsEnd, 30), ads.report).days.flatMap(
            ({ date, value, pageViews }) =>
              value == null || pageViews == null
                ? []
                : [[date, { estimatedUsd: value, pageViews }] as const],
          ),
        ),
        ads.report.data?.totals,
      )
    : browser.ads;
  const rate = manual.fx;
  const fx =
    rate &&
    validDate(rate.date) &&
    rate.date >= shiftDate(adsEnd, -29) &&
    rate.date <= adsEnd &&
    typeof rate.source === 'string' &&
    rate.source.trim() &&
    Number.isFinite(rate.krwPerUsd) &&
    rate.krwPerUsd > 0
      ? { date: rate.date, source: rate.source, krwPerUsd: rate.krwPerUsd }
      : null;
  const krw = amount && fx ? amount.estimatedUsd * fx.krwPerUsd : null;
  const delivery = sameMonth(api?.delivery?.window) ? deliveryDetails(api?.delivery?.report) : null;
  const observed = browser.summary.adsense;
  const browserDelivery =
    observed.status === 'eligible' &&
    (observed.requests !== null ||
      observed.impressions !== null ||
      observed.activeViewPercent !== null)
      ? {
          source: 'browser',
          requests: observed.requests,
          matched: observed.matched,
          coveragePercent:
            observed.requests && observed.matched !== null
              ? (100 * observed.matched) / observed.requests
              : null,
          impressions: observed.impressions,
          activeViewPercent: observed.activeViewPercent,
        }
      : null;
  const adsense = {
    domain: REPORTING_TARGETS.host,
    timeZone: adsZone,
    ...range(adsEnd, 30),
    source: useAds ? 'api' : amount ? 'browser' : 'unavailable',
    estimatedUsd: amount?.estimatedUsd ?? null,
    estimatedKrw: { actual: krw },
    pageViews: { actual: amount?.pageViews ?? null },
    pageRpmKrw: {
      actual: krw !== null && amount?.pageViews ? (krw * 1000) / amount.pageViews : null,
    },
    delivery: delivery ?? browserDelivery,
  };
  const direct = earnedRevenue(now, manual.direct, adsEnd);
  const combinedKrw = {
    actual: krw !== null && direct.earnedKrw.actual !== null ? krw + direct.earnedKrw.actual : null,
  };
  const day = Math.max(0, Math.min(totalDays, campaignDay(today)));
  const checkpoints = milestones.map(([date, goal]) => ({
    day: campaignDay(date),
    date,
    ...score(daily.get(date) ?? null, goal, date > gaEnd),
  }));
  const reviews = checkpoints.map((check, index) => {
    let status = check.status === 'below' ? 'action' : 'on-track';
    if (check.status === 'unknown') status = 'unverified';
    if (check.date === periodEnd && check.actual !== null) status = 'review';
    if (check.status === 'pending') status = 'pending';
    return { ...check, status, recommendation: milestones[index][2] };
  });
  const status = firstObservedReach
    ? 'reached'
    : gaEnd < periodEnd
      ? 'awaiting-settlement'
      : missingDates.length
        ? 'incomplete'
        : 'below';
  const warnings = [];
  if (missingDates.length)
    warnings.push('Missing settled GA4 dates (KST) · ' + missingDates.join(', '));
  if (firstObservedReach && !firstReached)
    warnings.push('An earlier date is missing. The first day over the threshold is unverified.');
  if (audience.average === null)
    warnings.push('The seven-day mean requires seven eligible daily GA4 totalUsers counts.');
  if (amount?.pageViews === 0) warnings.push('Page RPM needs a positive AdSense page-view count.');
  if (adsense.delivery?.requests == null) warnings.push('AdSense request coverage is unverified.');
  else if (adsense.delivery.requests === 0)
    warnings.push('No requests recorded. Check consent, eligible placements and tag delivery.');
  else if (adsense.delivery.matched === 0)
    warnings.push('No requests matched. Check AdSense alerts, policy and serving restrictions.');
  else if (adsense.delivery.impressions === 0)
    warnings.push('No impressions recorded. Check whether matched ads can render.');
  if (adsense.delivery?.activeViewPercent == null) warnings.push('Active View is unverified.');
  else if (adsense.delivery.activeViewPercent === 0 && adsense.delivery.impressions)
    warnings.push('No viewability recorded. Check measured coverage and placement visibility.');
  const current = acquisition(metrics, 'current', capturedAt);
  if (!current.search && !browser.summary.gsc) warnings.push('GSC Web totals are unverified.');
  if (!current.channels && !browser.summary.channels)
    warnings.push('GA4 session channel groups are unverified.');
  return {
    at: now.toISOString(),
    periodStart,
    periodEnd,
    totalDays,
    finalSettlementDate,
    day,
    status,
    audience,
    final,
    pageViews,
    adsense,
    direct,
    combinedKrw,
    fx,
    metricsAt,
    cloudflare:
      metricsAt && metrics.cloudflare?.at === metricsAt
        ? readTraffic(metrics.cloudflare, now)
        : null,
    acquisition: { current, previous: acquisition(metrics, 'previous', capturedAt) },
    operations: operationsSummary(ledger, now),
    checkpoints,
    reviews,
    manual: browser.summary,
    warnings,
  };
}
