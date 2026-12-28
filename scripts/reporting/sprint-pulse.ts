import { REPORTING_TARGETS, reportingAccessToken } from './auth';
import { gaReport, type ReportResult, type WindowDates } from './client';
import { collectHourlyTraffic } from './cloudflare-traffic';
import {
  countRows,
  experimentActivity,
  toolLandingDimensions,
  toolLandingMetrics,
} from './growth-90';
import { analyticsZone, localDate, numberFromProvider, shiftDate } from './growth-goals';

type Sources = {
  ga: () => Promise<string | null>;
  cloudflare: NonNullable<Parameters<typeof collectHourlyTraffic>[1]>;
  transport: typeof fetch;
};

const hourMetrics = ['totalUsers', 'screenPageViews'];

function observed(report: ReportResult) {
  return report.status === 'observed' && report.truncated === false ? report.data : undefined;
}

function completedHours(report: ReportResult, dates: WindowDates, now: Date) {
  const rows = countRows(observed(report), ['dateHour'], hourMetrics);
  if (!rows) return null;
  const hours: { hour: string; users: number; views: number }[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const raw = row.dimensionValues[0]?.value;
    const users = numberFromProvider(row.metricValues[0]?.value, true);
    const views = numberFromProvider(row.metricValues[1]?.value, true);
    if (
      typeof raw !== 'string' ||
      !/^\d{8}(?:[01]\d|2[0-3])$/.test(raw) ||
      users === null ||
      views === null ||
      seen.has(raw)
    )
      return null;
    seen.add(raw);
    const day = raw.slice(0, 4) + '-' + raw.slice(4, 6) + '-' + raw.slice(6, 8);
    const hour = day + 'T' + raw.slice(8) + ':00:00+09:00';
    if ((day !== dates.startDate && day !== dates.endDate) || Date.parse(hour) > now.getTime())
      return null;
    if (Date.parse(hour) + 3_600_000 <= now.getTime()) hours.push({ hour, users, views });
  }
  return hours.length ? hours.sort((a, b) => a.hour.localeCompare(b.hour)) : null;
}

async function readToken() {
  if (process.env.GA4_PROPERTY_ID && process.env.GA4_PROPERTY_ID !== REPORTING_TARGETS.property)
    return null;
  return (await reportingAccessToken().catch(() => null)) || process.env.GA4_ACCESS_TOKEN || null;
}

async function collectAnalytics(now: Date, sources?: Sources) {
  const endDate = localDate(now, analyticsZone);
  const dates = { startDate: shiftDate(endDate, -1), endDate };
  let token: string | null;
  try {
    token = await (sources?.ga ?? readToken)();
  } catch {
    token = null;
  }
  const request = (name: string, dimensions: string[], metrics: string[]) =>
    gaReport(name, dates, dimensions, metrics, token, sources?.transport)
      .catch(() => ({ name, status: 'unavailable' as const }));
  const [hourly, arrivals, events] = await Promise.all([
    request('GA4 provisional hours', ['dateHour'], hourMetrics),
    request('GA4 provisional landings', toolLandingDimensions, toolLandingMetrics),
    request('GA4 provisional actions', ['hostName', 'eventName', 'pagePath'], ['eventCount', 'totalUsers']),
  ]);
  const { playArrivals, playEvents, debutEvents } = experimentActivity(
    countRows(observed(arrivals), toolLandingDimensions, toolLandingMetrics),
    observed(events),
  );
  const actions: Record<string, number> = {};
  for (const [name, value] of Object.entries({ ...playEvents, ...debutEvents })) {
    if (value !== null) actions[name] = value;
  }
  return {
    gaHours: completedHours(hourly, dates, now),
    playArrivals,
    actions: Object.keys(actions).length ? actions : null,
  };
}

// GA4 hours are provisional. Landings and events span both KST dates through query time.
export async function collectPulse(now: Date, sources?: Sources) {
  const [traffic, analytics] = await Promise.all([
    collectHourlyTraffic(now, sources?.cloudflare, sources?.transport),
    collectAnalytics(now, sources),
  ]);
  return { ...traffic, ...analytics };
}
