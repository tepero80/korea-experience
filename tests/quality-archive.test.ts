import assert from 'node:assert/strict';
import test from 'node:test';
import { archiveReview, archiveSummary } from '../scripts/quality/archive';
import { assessRetirement } from '../lib/retirement';

const now = new Date('2026-12-16T16:00:00Z'); // December 17 in Korea
const url = 'https://koreaexperience.com/blog/example';
const post = {
  slug: 'example',
  id: 'guide:example',
  title: 'Example',
  content: 'An old answer.',
  publicationStatus: 'legacy-declared' as const,
  date: '2015-01-01',
  reviewed: false,
  indexable: true,
};
const sitemap = '<urlset><url><loc>' + url + '</loc></url></urlset>';
const observation = {
  provider: 'Cloudflare Pages',
  project: 'korea-experience',
  completedUTC: '2026-09-17T16:00:00Z',
  results: [
    {
      path: '/sitemap.xml',
      status: '200',
      identified: true,
      bytes: Buffer.byteLength(sitemap),
      publicSitemap: 1,
    },
  ],
};
const group = (path?: string) => ({ total: 1, examples: path ? { [path]: '2026-11-02' } : {} });
const coverage = {
  property: 'sc-domain:koreaexperience.com',
  scope: 'submitted',
  asOf: '2026-12-17',
  groups: { indexed: group(), crawled: group(url), discovered: group() },
};
const inputs = { sitemap, observation, coverage };

test('only exact submitted URL examples and a dated public observation start a review', () => {
  const [row] = archiveReview([post], inputs, now).rows;
  assert.equal(row.publicBy, '2026-09-18');
  assert.equal(row.reviewOn, '2026-12-17');
  assert.equal(row.queue, 'review');
  assert.ok(row.missing.includes('dynamic-references'));
  assert.ok(row.missing.includes('live-index-inspection'));
  assert.equal(row.uses.views, null);
  assert.equal(row.uses.clicks, null);
  assert.equal(row.uses.backlinks, null);
  assert.equal(
    archiveReview(
      [post],
      { ...inputs, coverage: { ...coverage, asOf: '2026-12-16' } },
      new Date('2026-12-16T01:00:00Z'),
    ).rows[0].queue,
    'observe',
  );
  for (const extra of [
    { observation: undefined },
    { sitemap: sitemap.replace('example', 'another') },
  ]) {
    const [gap] = archiveReview([post], { ...inputs, ...extra }, now).rows;
    assert.equal(gap.publicBy, null);
    assert.equal(gap.queue, 'hold');
  }
  for (const example of [undefined, url + '/', url.replace('/blog/', '/ja/blog/')]) {
    const groups = { ...coverage.groups, crawled: group(example) };
    const [gap] = archiveReview([post], { ...inputs, coverage: { ...coverage, groups } }, now).rows;
    assert.equal(gap.state, 'unknown');
    assert.equal(gap.queue, 'hold');
  }
  const groups = { ...coverage.groups, indexed: group(url), crawled: group() };
  assert.equal(
    archiveReview([post], { ...inputs, coverage: { ...coverage, groups } }, now).rows[0].queue,
    'protected',
  );
});

test('a rewrite delays review, and an editorial check alone does not start an improvement cycle', () => {
  const [row] = archiveReview([{ ...post, updated: '2026-11-20' }], inputs, now).rows;
  assert.equal(row.reviewOn, '2026-12-18');
  assert.equal(row.queue, 'observe');
  const [checked] = archiveReview([{ ...post, checkedAt: '2026-12-16' }], inputs, now).rows;
  assert.equal(checked.reviewOn, '2026-12-17');
  const [recent] = archiveReview(
    [{ ...post, date: '2026-12-05', publicationStatus: 'verified-release' }],
    { coverage },
    now,
  ).rows;
  assert.equal(recent.reviewOn, '2027-03-05');
  assert.equal(recent.queue, 'observe');
});

test('protect observed use by source and keep mixed-host use separate from apex views', () => {
  const path = '/blog/example';
  const audience = {
    domain: 'koreaexperience.com',
    observedAt: now.toISOString(),
    ga4: { publicGuideViews: { [path]: 3 } },
    gsc: {
      property: coverage.property,
      guideClicks: { [path]: 2 },
      guideLinkCounts: { [path]: 1 },
    },
  };
  const [row] = archiveReview([post], { ...inputs, audience }, now).rows;
  assert.equal(row.queue, 'protected');
  assert.equal(row.uses.clicks, 2);
  assert.equal(row.uses.views, 3);
  assert.equal(row.uses.backlinks, 1);
  const mixed = {
    ...audience,
    ga4: { mixedHostGuidePaths: [path] },
    gsc: { property: coverage.property },
  };
  const [other] = archiveReview([post], { ...inputs, audience: mixed }, now).rows;
  assert.equal(other.uses.views, null);
  assert.ok(other.protections.includes('mixed-host-views'));
  assert.equal(other.queue, 'protected');
});

test('a single apex visit or a single external link protects an otherwise text-only guide', () => {
  for (const value of [
    { ga4: { publicGuideViews: { '/blog/example': 1 } } },
    { gsc: { property: coverage.property, guideLinkCounts: { '/blog/example': 1 } } },
  ]) {
    const audience = { domain: 'koreaexperience.com', observedAt: now.toISOString(), ...value };
    const [row] = archiveReview([post], { ...inputs, audience }, now).rows;
    assert.equal(row.queue, 'protected');
  }
});

test('flag truly absent images separately from image markup and useful checklists', () => {
  for (const content of [
    '![diagram](/x.png)',
    '<img src="x" />',
    '<GuidePhoto id="x"/>',
    '<ImageGallery />',
  ]) {
    const [row] = archiveReview([{ ...post, content }], inputs, now).rows;
    assert.equal(row.noHeroOrBodyMedia, false);
  }
  const useful = { ...post, reviewed: true, editorial: { heroOmissionReason: 'Checklist' } };
  const source = { ...post, slug: 'another', content: '[Checklist](/blog/example)' };
  const row = archiveReview([useful, source], inputs, now).rows.find((r) => r.slug === post.slug)!;
  assert.equal(row.noHeroOrBodyMedia, true);
  assert.equal(row.omissionReason, 'Checklist');
  assert.equal(row.queue, 'review');
  assert.deepEqual(row.inbound, ['another']);
});

test('the exceptional early review applies only to the named unillustrated batch for one day', () => {
  const checked = { ...post, updated: '2026-11-25' };
  const exception = { day: '2026-12-17', slugs: ['example'] };
  const [early] = archiveReview([checked], { ...inputs, exception }, now).rows;
  assert.equal(early.queue, 'review');
  assert(early.earlyReview);
  assert.equal(early.reviewOn, '2026-12-23');
  assert(early.missing.includes('saves'));
  for (const entry of [
    { ...exception, day: '2026-12-16' },
    { ...exception, slugs: ['other'] },
  ]) {
    assert.equal(
      archiveReview([checked], { ...inputs, exception: entry }, now).rows[0].queue,
      'observe',
    );
  }
  assert.equal(
    archiveReview([{ ...checked, content: '![A photo](/example)' }], { ...inputs, exception }, now)
      .rows[0].queue,
    'observe',
  );
  assert.equal(
    archiveReview([checked], { ...inputs, exception, observation: undefined }, now).rows[0].queue,
    'hold',
  );
});

test('only a separate, complete editorial assessment can retire a disposable fixture', () => {
  const evidence = {
    ageDays: 90,
    indexed: false,
    recentClicks: 0,
    backlinks: 0,
    saves: 0,
    intentionalNoindex: false,
    technicalIssue: false,
    seasonalValue: false,
    journeyRole: false,
    useful: false,
  };
  assert.equal(assessRetirement(evidence).action, 'retire');
  assert.equal(assessRetirement({ ...evidence, saves: null }).action, 'hold');
  assert.equal(assessRetirement({ ...evidence, useful: true }).action, 'improve');
});

test('future or missing submitted evidence and incomplete archive snapshots stay on hold', () => {
  for (const evidence of [
    undefined,
    { ...coverage, asOf: '2027-01-01' },
    { ...coverage, asOf: '2026-11-31' },
  ]) {
    const [row] = archiveReview([post], { ...inputs, coverage: evidence }, now).rows;
    assert.equal(row.queue, 'hold');
    assert.equal(row.state, 'unknown');
  }
  const incomplete = {
    ...observation,
    results: [{ ...observation.results[0], identified: false }],
  };
  assert.equal(
    archiveReview([post], { ...inputs, observation: incomplete }, now).rows[0].publicBy,
    null,
  );
});

test('a verified improvement extends the source-only date, and a prior inspection cannot clear it', () => {
  const tracking = [
    {
      id: post.id,
      url,
      checksDue: [],
      substantiveUpdates: [{ commit: 'example', verifiedAt: '2026-11-19T16:05:00Z' }],
    },
  ];
  const audience = {
    domain: 'koreaexperience.com',
    observedAt: '2026-11-18T01:00:00Z',
    gsc: {
      property: coverage.property,
      inspected: {
        '/blog/example': {
          matches: true,
          crawledNotIndexed: true,
          fetchOK: true,
          crawlAllowed: true,
          indexingAllowed: true,
          sitemapIssue: null,
          lastCrawl: '2026-11-17',
        },
      },
    },
  };
  const [row] = archiveReview(
    [{ ...post, updated: '2026-10-01' }],
    { ...inputs, tracking, audience },
    now,
  ).rows;
  assert.equal(row.improvementReviewOn, '2026-12-18');
  assert.equal(row.queue, 'observe');
  assert.ok(row.missing.includes('live-index-inspection'));
});

test('observed search clicks alone protect a text-only page, even with no source links', () => {
  const audience = {
    domain: 'koreaexperience.com',
    observedAt: now.toISOString(),
    gsc: { property: coverage.property, guideClicks: { '/blog/example': 1 } },
  };
  const [row] = archiveReview([post], { ...inputs, audience }, now).rows;
  assert.equal(row.queue, 'protected');
  assert.deepEqual(row.protections, ['search-clicks']);
  assert.equal(row.noHeroOrBodyMedia, true);
});

test('an unavailable local hero file cannot stand in for an actual image', () => {
  const missing = { ...post, image: '/images/archive-fixture-unavailable.webp' };
  const [row] = archiveReview([missing], inputs, now).rows;
  assert.equal(row.hero, 'unavailable');
  assert.equal(row.noHeroOrBodyMedia, true);
  assert.ok(row.flags.includes('missing-hero-file'));
});

test('a missing snapshot reports uncertainty without presenting a zero usage estimate', () => {
  const report = archiveReview([post], {}, now);
  const message = archiveSummary(report);
  assert.match(message, /미색인 여부를 판단할 수 없습니다/);
  assert.match(message, /이용 여부를 확인할 수 없습니다/);
  assert.doesNotMatch(message, /미색인으로 확인된 글은 0개/);
});
