import catalog from '../../public/content-catalog.json';
import { REPORTING_TARGETS } from './auth';
import type { ReportResult, WindowDates } from './client';
import { eligibleAudienceMetadata, numberFromProvider, shiftDate } from './growth-goals';

type Rows = ReportResult['data'];
const guides = new Set(catalog.map((item) => item.slug));

export function gaRows(data: Rows, dimensions: string[], metrics: string[]) {
  const names = (headers: { name?: string }[] | undefined) =>
    Array.isArray(headers) ? headers.map((h) => h?.name).join() : '';
  if (
    !eligibleAudienceMetadata(data?.metadata) ||
    !Array.isArray(data?.rows) ||
    names(data.dimensionHeaders) !== dimensions.join() ||
    names(data.metricHeaders) !== metrics.join() ||
    data.rows.length !== Number(data.rowCount ?? data.rows.length)
  )
    return null;
  return data.rows as {
    dimensionValues?: { value: string }[];
    metricValues?: { value: string }[];
  }[];
}

function totals(data: Rows) {
  const rows = gaRows(data, [], ['activeUsers', 'screenPageViews']);
  if (rows?.length !== 1) return null;
  const activeUsers = numberFromProvider(rows[0].metricValues?.[0]?.value, true);
  const pageViews = numberFromProvider(rows[0].metricValues?.[1]?.value, true);
  return activeUsers === null || pageViews === null ? null : { activeUsers, pageViews };
}

function popular(data: Rows) {
  const rows = gaRows(data, ['pagePath'], ['screenPageViews']);
  if (!rows) return null;
  const counts = new Map<string, number>();
  for (const row of rows) {
    const slug = /^\/blog\/([a-z0-9-]+)\/?$/.exec(row.dimensionValues?.[0]?.value ?? '')?.[1];
    if (!slug || !guides.has(slug)) continue;
    const views = numberFromProvider(row.metricValues?.[0]?.value, true);
    if (views === null) return null;
    counts.set(slug, (counts.get(slug) ?? 0) + views);
  }
  return [...counts]
    .map(([slug, views]) => ({ slug, views }))
    .sort((a, b) => b.views - a.views || a.slug.localeCompare(b.slug))
    .slice(0, 10);
}

function revenueBy(
  data: Rows,
  window: WindowDates | undefined,
  dimension: 'COUNTRY_CODE' | 'PLATFORM_TYPE_CODE',
) {
  const headers = [
    'DATE',
    'DOMAIN_NAME',
    dimension,
    'ESTIMATED_EARNINGS',
    'PAGE_VIEWS',
    'PAGE_VIEWS_RPM',
  ];
  if (
    !window ||
    !Array.isArray(data?.headers) ||
    !Array.isArray(data?.rows) ||
    !data.rows.length ||
    data.headers.length !== headers.length ||
    headers.some((name, i) => name !== data.headers[i]?.name) ||
    data.headers[3].currencyCode !== 'USD' ||
    data.headers[5].currencyCode !== 'USD' ||
    Number(data.totalMatchedRows ?? data.rows.length) !== data.rows.length
  )
    return null;
  const seen = new Set<string>();
  const grouped = new Map<string, { estimatedUsd: number; pageViews: number }>();
  for (const row of data.rows) {
    if (!Array.isArray(row?.cells) || row.cells.length !== headers.length) return null;
    const [date, host, key, amount, views] = row.cells.map((c: { value: string }) => c?.value);
    if (
      typeof key !== 'string' ||
      host !== REPORTING_TARGETS.host ||
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      shiftDate(date, 0) !== date ||
      date < window.startDate ||
      date > window.endDate ||
      seen.has(date + '/' + key) ||
      !(dimension === 'COUNTRY_CODE' ? /^(?:[A-Z]{2}|\d{3})$/ : /^[A-Za-z0-9_-]{1,32}$/).test(key)
    )
      return null;
    const estimatedUsd = numberFromProvider(amount);
    const pageViews = numberFromProvider(views, true);
    if (estimatedUsd === null || pageViews === null) return null;
    seen.add(date + '/' + key);
    const total = grouped.get(key) ?? { estimatedUsd: 0, pageViews: 0 };
    total.estimatedUsd += estimatedUsd;
    total.pageViews += pageViews;
    grouped.set(key, total);
  }
  return [...grouped]
    .map(([key, total]) => ({
      key,
      ...total,
      rpmUsd: total.pageViews ? (1000 * total.estimatedUsd) / total.pageViews : null,
    }))
    .sort((a, b) => b.pageViews - a.pageViews || a.key.localeCompare(b.key));
}

export function periodPerformance(get: (name: string) => Rows, window?: WindowDates) {
  return {
    audience: totals(get('GA4 audience and views')),
    popular: popular(get('GA4 guide views')),
    byCountry: revenueBy(get('AdSense country revenue'), window, 'COUNTRY_CODE'),
    byPlatform: revenueBy(get('AdSense site revenue'), window, 'PLATFORM_TYPE_CODE'),
  };
}
