import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isLocalizedLocale } from '../../lib/i18n';
import { getAllPosts } from '../../lib/posts';
import { SITE_CONFIG } from '../../lib/constants';

const states = ['indexed', 'discovered', 'crawled'] as const;
type State = (typeof states)[number];
type Coverage = {
  property: string;
  scope: string;
  asOf: string;
  groups: Record<State, { total: number; examples: Record<string, string> }>;
};
type Totals = Record<State | 'unknown', number>;

export function classifyCoverage(
  paths: string[],
  evidence?: Coverage,
  links?: Record<string, number>,
) {
  const status = new Map<string, { state: State; lastCrawl: string | null }>();
  let submitted = 0;
  if (evidence) {
    if (
      evidence.property !== 'sc-domain:koreaexperience.com' ||
      evidence.scope !== 'submitted' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(evidence.asOf)
    )
      throw Error('Expected dated submitted URL evidence for koreaexperience.com.');
    for (const state of states) {
      const { total, examples } = evidence.groups[state];
      if (!Number.isSafeInteger(total) || total < Object.keys(examples).length)
        throw Error('Invalid Search Console totals.');
      submitted += total;
      for (const [url, date] of Object.entries(examples)) {
        if (status.has(url))
          throw Error('Conflicting URL examples. Check report dates and filters.');
        const lastCrawl =
          state !== 'discovered' && /^20\d\d-\d\d-\d\d$/.test(date) && date <= evidence.asOf
            ? date
            : null;
        status.set(url, { state, lastCrawl });
      }
    }
  }
  const guides = new Map(getAllPosts().map((post) => [post.slug, post]));
  const byLocale: Record<string, Totals> = {};
  const byTopic: Record<string, Totals> = {};
  const rows = paths.map((path) => {
    const first = path.split('/')[1];
    const locale = isLocalizedLocale(first) ? first : 'en';
    const route = locale === 'en' ? path : path.slice(locale.length + 1) || '/';
    const slug = /^\/blog\/([a-z0-9-]+)$/.exec(route)?.[1];
    const guide = slug && slug !== 'category' ? guides.get(slug) : undefined;
    const topic = guide?.categoryId ?? (route.split('/')[1] || 'home');
    const observation = status.get(SITE_CONFIG.url + path);
    const state = observation?.state ?? 'unknown';
    for (const [group, key] of [
      [byLocale, locale],
      [byTopic, topic],
    ] as const) {
      group[key] ??= { indexed: 0, discovered: 0, crawled: 0, unknown: 0 };
      group[key][state]++;
    }
    return {
      path,
      locale,
      topic,
      state,
      lastCrawl: observation?.lastCrawl ?? null,
      incomingPages: links?.[path] ?? null,
      publicationDate:
        locale === 'en' && guide?.publicationStatus === 'verified-release' ? guide.date : null,
      englishSourceUpdated: guide?.updated ?? null,
    };
  });
  const matched = rows.filter((row) => row.state !== 'unknown').length;
  return {
    indexingAsOf: evidence?.asOf ?? null,
    submittedUrls: evidence ? submitted : null,
    indexedSubmittedUrls: evidence?.groups.indexed.total ?? null,
    currentSitemap: paths.length,
    matched,
    unmatchedExamples: status.size - matched,
    unknown: rows.length - matched,
    byLocale,
    byTopic,
    rows,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = '.private/reports';
  const input = root + '/search-coverage.json';
  const audit = JSON.parse(fs.readFileSync(root + '/export-links-latest.json', 'utf8'));
  const paths = Array.from(
    fs.readFileSync('out/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g),
    ([, url]) => {
      if (!url.startsWith(SITE_CONFIG.url + '/')) throw Error('Unexpected sitemap host.');
      return new URL(url).pathname;
    },
  );
  if (new Set(paths).size !== paths.length) throw Error('Duplicate sitemap URL.');
  const summary = classifyCoverage(
    paths,
    fs.existsSync(input) ? JSON.parse(fs.readFileSync(input, 'utf8')) : undefined,
    audit.incomingPages,
  );
  const { rows, ...totals } = summary;
  fs.writeFileSync(root + '/search-coverage-latest.json', JSON.stringify(summary, null, 2) + '\n');
  console.log(JSON.stringify(totals, null, 2));
}
