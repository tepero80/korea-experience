import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { factualRiskTitle } from '../../lib/archive-integrity';
import { SITE_CONFIG } from '../../lib/constants';
import { internalGuideLinks } from '../../lib/content-links';
import type { EditorialGuide } from '../../lib/content-types';
import { generatedArchiveCoverHash, guideHeroPhotograph } from '../../lib/media';
import { getAllPosts, getImageDimensions, getPostBySlug, type Post } from '../../lib/posts';
import { activeCampaigns, socialQueue } from '../../lib/social-queue';
import { classifyCoverage } from '../growth/coverage';
import { analyticsZone, localDate, shiftDate } from '../reporting/growth-goals';
import type { TrackedInspection } from '../reporting/inspection-checkpoints';

type Guide = Pick<
  Post,
  | 'slug'
  | 'id'
  | 'title'
  | 'content'
  | 'reviewed'
  | 'indexable'
  | 'date'
  | 'publicationStatus'
  | 'updated'
  | 'checkedAt'
  | 'image'
> & { editorial?: Partial<EditorialGuide> };
type Counts = Record<string, number>;
type Period = { from?: string; through?: string; caveat?: string };
type Inputs = {
  exception?: { day: string; slugs: string[] };
  coverage?: Parameters<typeof classifyCoverage>[1];
  sitemap?: string;
  observation?: {
    provider: string;
    project: string;
    completedUTC: string;
    commit?: string;
    results: {
      path: string;
      status: string;
      identified: boolean;
      bytes: number;
      publicSitemap: number;
    }[];
  };
  tracking?: TrackedInspection[];
  exportLinks?: { at: string; incomingPages: Counts };
  audience?: {
    domain: string;
    observedAt: string;
    ga4?: Period & {
      publicGuideViews?: Counts;
      mixedHostGuidePaths?: string[];
      mixedHostFrom?: string;
      mixedHostThrough?: string;
    };
    gsc?: Period & {
      property: string;
      guideClicks?: Counts;
      linkedGuidePaths?: string[];
      guideLinkCounts?: Counts;
      inspected?: Record<
        string,
        {
          matches: boolean;
          crawledNotIndexed: boolean;
          discoveredNotIndexed?: boolean;
          fetchOK: boolean;
          crawlAllowed: boolean;
          indexingAllowed: boolean;
          sitemapIssue: string | null;
          lastCrawl: string | null;
        }
      >;
    };
  };
};

function publicSnapshot({ sitemap, observation }: Inputs, now: Date) {
  if (
    !sitemap ||
    observation?.provider !== 'Cloudflare Pages' ||
    observation.project !== 'korea-experience'
  )
    return;
  const proof = observation.results?.find((r) => r.path === '/sitemap.xml');
  const urls = new Set(Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]));
  const at = new Date(observation.completedUTC);
  if (
    !(at <= now) ||
    proof?.status !== '200' ||
    proof.identified !== true ||
    proof.bytes !== Buffer.byteLength(sitemap) ||
    proof.publicSitemap !== urls.size
  )
    return;
  return { urls, day: localDate(at, analyticsZone), commit: observation.commit };
}

function heroKind(post: Guide) {
  if (!post.image) return 'none';
  if (post.image.startsWith('/') && !getImageDimensions(post.image)) return 'unavailable';
  if (generatedArchiveCoverHash(post.slug, post.image)) return 'generated-illustration';
  return guideHeroPhotograph(post.editorial?.heroMediaId, post.image) ? 'photograph' : 'other';
}

function media(post: Guide) {
  const hero = heroKind(post);
  const bodyMedia =
    /!\[[^\]]*\](?:\(|\[)|<(?:GuidePhoto|ImageGallery|img|Image|picture|video|svg)\b/i.test(
      post.content,
    );
  return {
    hero,
    bodyMedia,
    noHeroOrBodyMedia: (hero === 'none' || hero === 'unavailable') && !bodyMedia,
  };
}

function observed(count?: number) {
  return count !== undefined && Number.isFinite(count) && count > 0 ? count : null;
}

export function archiveReview(posts: Guide[], inputs: Inputs, now = new Date()) {
  const today = localDate(now, analyticsZone);
  const snapshot = publicSnapshot(inputs, now);
  const paths = posts.map((p) => '/blog/' + p.slug);
  const asOf = inputs.coverage?.asOf;
  const dated =
    asOf &&
    asOf <= today &&
    Number.isFinite(Date.parse(asOf)) &&
    new Date(asOf).toISOString().slice(0, 10) === asOf;
  const coverage = classifyCoverage(
    paths,
    dated ? inputs.coverage : undefined,
    inputs.exportLinks?.incomingPages,
  );
  const audience = inputs.audience;
  if (
    audience &&
    (audience.domain !== new URL(SITE_CONFIG.url).hostname ||
      (audience.gsc && audience.gsc.property !== 'sc-domain:koreaexperience.com') ||
      !(new Date(audience.observedAt) <= now))
  )
    throw Error('Check archive audience scope and date.');
  const { ga4, gsc } = audience ?? {};
  const checkedToday =
    audience && localDate(new Date(audience.observedAt), analyticsZone) === today;
  const campaigns = new Set(activeCampaigns(socialQueue, now).map((c) => c.slug));
  const mixedHosts = new Set(ga4?.mixedHostGuidePaths);
  const linkedPaths = new Set(gsc?.linkedGuidePaths);
  const exceptions = new Set(inputs.exception?.day === today ? inputs.exception.slugs : []);
  const tracking = new Map<string, TrackedInspection>();
  for (const observation of inputs.tracking ?? []) {
    const key = JSON.stringify([observation.id, observation.url]);
    if (!tracking.has(key)) tracking.set(key, observation);
  }
  const incoming = new Map<string, Set<string>>();
  for (const post of posts) {
    for (const slug of [
      ...internalGuideLinks(post.content),
      ...(post.editorial?.relations ?? []).map((r) => r.slug),
    ]) {
      if (!incoming.has(slug)) incoming.set(slug, new Set());
      incoming.get(slug)!.add(post.slug);
    }
  }
  const rows = posts.map((post, i) => {
    const { path, state, lastCrawl, incomingPages } = coverage.rows[i];
    const url = SITE_CONFIG.url + path;
    const tracked = tracking.get(JSON.stringify([post.id, url]));
    const publicBy =
      [
        snapshot?.urls.has(url) ? snapshot.day : null,
        post.publicationStatus === 'verified-release' ? post.date : null,
        tracked?.verifiedPublicAt
          ? localDate(new Date(tracked.verifiedPublicAt), analyticsZone)
          : null,
      ]
        .filter((day): day is string => !!day && day <= today)
        .sort()[0] ?? null;
    const updates =
      tracked?.substantiveUpdates?.map((u) => localDate(new Date(u.verifiedAt), analyticsZone)) ??
      [];
    const updated = [...updates, post.updated ?? ''].sort().at(-1) || null;
    const improvementReviewOn = updated ? shiftDate(updated, 28) : null;
    const initialReviewOn = publicBy ? shiftDate(publicBy, 90) : null;
    const reviewOn =
      initialReviewOn && improvementReviewOn && improvementReviewOn > initialReviewOn
        ? improvementReviewOn
        : initialReviewOn;
    const olderUnindexed =
      !!initialReviewOn &&
      initialReviewOn <= today &&
      (state === 'crawled' || state === 'discovered');
    const uses = {
      clicks: observed(gsc?.guideClicks?.[path]),
      views: observed(ga4?.publicGuideViews?.[path]),
      mixedHostViews: mixedHosts.has(path) ? true : null,
      backlinks: observed(gsc?.guideLinkCounts?.[path]),
    };
    const inspection = gsc?.inspected?.[path] ?? null;
    const protections = [
      !post.indexable && 'intentional-noindex',
      state === 'indexed' && 'indexed',
      uses.clicks && 'search-clicks',
      uses.views && 'apex-views',
      uses.mixedHostViews && 'mixed-host-views',
      (uses.backlinks || linkedPaths.has(path)) && 'backlinks',
      campaigns.has(post.slug) && 'campaign',
    ].filter((reason): reason is string => !!reason);
    const missing = [
      !publicBy && 'public-date',
      state === 'unknown' && 'exact-submitted-example',
      (!checkedToday ||
        !inspection?.matches ||
        !(inspection.crawledNotIndexed || inspection.discoveredNotIndexed)) &&
        'live-index-inspection',
      (!inspection?.fetchOK ||
        !inspection.crawlAllowed ||
        !inspection.indexingAllowed ||
        inspection.sitemapIssue) &&
        'technical-review',
      !uses.clicks && 'search-clicks',
      !uses.views && 'apex-views',
      !uses.backlinks && 'backlinks',
      'saves',
      'dynamic-references',
      'season-and-journey',
      'editorial-reading',
      !updates.length && 'improvement-history',
    ].filter((reason): reason is string => !!reason);
    const images = media(post);
    const earlyReview = Boolean(
      olderUnindexed &&
      images.noHeroOrBodyMedia &&
      improvementReviewOn &&
      improvementReviewOn > today &&
      exceptions.has(post.slug),
    );
    function reviewQueue() {
      if (protections.length) return 'protected';
      if (!reviewOn || state === 'unknown') return 'hold';
      if (reviewOn > today && !earlyReview) return 'observe';
      return 'review';
    }
    const flags = [
      images.hero === 'unavailable' && 'missing-hero-file',
      !post.reviewed && 'unreviewed',
      !post.editorial?.sources?.length && !/https?:\/\//i.test(post.content) && 'no-source-links',
      /<ExpertTip\b/i.test(post.content) && 'withheld-attribution',
      !post.reviewed && factualRiskTitle(post.title) && 'factual-risk',
    ].filter((reason): reason is string => !!reason);
    return {
      slug: post.slug,
      title: post.title,
      url,
      queue: reviewQueue(),
      state,
      lastCrawl,
      publicBy,
      updated,
      olderUnindexed,
      checkedAt: post.checkedAt ?? null,
      improvementReviewOn,
      reviewOn,
      earlyReview,
      omissionReason: post.editorial?.heroOmissionReason ?? null,
      ...images,
      flags,
      uses,
      inspection,
      protections,
      missing,
      inbound: [...(incoming.get(post.slug) ?? [])],
      incomingPages,
    };
  });
  rows.sort(
    (a, b) =>
      Number(b.olderUnindexed) - Number(a.olderUnindexed) ||
      b.flags.length - a.flags.length ||
      Number(b.queue === 'review') - Number(a.queue === 'review') ||
      Number(b.noHeroOrBodyMedia) - Number(a.noHeroOrBodyMedia) ||
      a.slug.localeCompare(b.slug),
  );
  const older = rows.filter((r) => r.olderUnindexed);
  return {
    today,
    indexingAsOf: coverage.indexingAsOf,
    publicSnapshot: snapshot?.day ?? null,
    snapshotCommit: snapshot?.commit ?? null,
    exportedAt: inputs.exportLinks?.at ?? null,
    observedAt: audience?.observedAt ?? null,
    periods: {
      search: [gsc?.from, gsc?.through],
      apex: [ga4?.from, ga4?.through],
      mixedHost: [ga4?.mixedHostFrom, ga4?.mixedHostThrough],
    },
    caveats: [ga4?.caveat, gsc?.caveat].filter(Boolean),
    total: rows.length,
    olderUnindexed: older.length,
    noHeroOrBodyMedia: older.filter((r) => r.noHeroOrBodyMedia).length,
    deliberateOmissions: older.filter((r) => r.noHeroOrBodyMedia && r.omissionReason).length,
    earlyReviews: older.filter((r) => r.earlyReview).length,
    recentEdits: older.filter((r) => r.improvementReviewOn && r.improvementReviewOn > today).length,
    rows,
  };
}

export function archiveSummary(report: ReturnType<typeof archiveReview>) {
  const older = report.rows.filter((r) => r.olderUnindexed);
  const first = older.filter((r) => r.flags.length && r.reviewOn && r.reviewOn <= report.today);
  const expedited = older
    .filter((r) => r.earlyReview && r.queue === 'review')
    .sort((a, b) => a.inbound.length - b.inbound.length || a.slug.localeCompare(b.slug));
  const nextReview = older
    .flatMap((r) =>
      !r.earlyReview && r.improvementReviewOn && r.improvementReviewOn > report.today
        ? [r.improvementReviewOn]
        : [],
    )
    .sort()[0];
  const review = first.slice(0, 15).map((row) => {
    const image = row.hero === 'generated-illustration' ? '생성 삽화' : '이미지 있음';
    return [
      `- [${row.title}](${row.url})`,
      row.noHeroOrBodyMedia ? '이미지 없음' : image,
      row.flags.includes('no-source-links') && '출처 링크 없음',
      row.flags.includes('withheld-attribution') && '인용 출처 확인 필요',
      row.uses.views && '본 도메인 조회 기록',
      row.uses.clicks && '검색 클릭 기록',
      row.uses.mixedHostViews && '여러 호스트의 합산 조회 기록',
      row.protections.length ? '보호 중' : '판단 보류',
      `연결 글 ${row.inbound.length}개`,
    ]
      .filter(Boolean)
      .join(' · ');
  });
  return [
    `# 이전 글 검토 · ${report.today} 한국 기준`,
    '',
    !report.publicSnapshot &&
      '과거 사이트맵 공개 증거가 없습니다. 게시 이력이 검증된 글만 집계합니다.',
    !report.observedAt && '방문·검색 실적 자료가 없어 이용 여부를 확인할 수 없습니다.',
    report.indexingAsOf
      ? `영문 글 ${report.total}개 중 공개 90일 이상이면서 ${report.indexingAsOf} Google 제출 URL 보고서에서 미색인으로 확인된 글은 ${older.length}개입니다.`
      : '날짜가 확인된 Google 제출 URL 보고서가 없어 미색인 여부를 판단할 수 없습니다.',
    older.length > 0 &&
      `대표 이미지와 본문 이미지가 모두 없는 글은 ${report.noHeroOrBodyMedia}개이며, 그중 ${report.deliberateOmissions}개에는 사진을 생략한 편집 사유가 있습니다.`,
    nextReview &&
      `수정 후 28일이 지나지 않은 글은 ${report.recentEdits}개입니다. 이번 예외를 제외한 가장 이른 재검토일은 ${nextReview}입니다.`,
    report.earlyReviews > 0 &&
      `이번에 한해 대기 기간을 생략한 글은 ${report.earlyReviews}개입니다. 그중 유입이나 링크 등 보호 신호가 확인되지 않은 글 ${expedited.length}개는 내용과 회원 참조를 따로 확인해야 합니다.`,
    ...(expedited.length
      ? [
          '',
          '## 이번 검토에서 본문이나 편집 추천으로 받는 링크가 없는 글',
          '',
          ...expedited
            .filter((r) => !r.inbound.length)
            .map(
              (r) =>
                `- [${r.title}](${r.url}) · ${r.inspection?.matches ? '검색 상태 확인 기록 있음' : '검색 상태 확인 필요'}`,
            ),
        ]
      : []),
    '',
    `## 관찰 기간이 지난 글 중 출처·편집 검토가 필요한 글 ${first.length}개`,
    '',
    '최대 15개를 표시합니다. 연결 글 수에는 본문과 편집자가 지정한 추천 글의 링크만 포함했습니다.',
    '',
    ...review,
    '',
    '클릭·방문·외부 링크 기록이 누락된 경우 사용 여부는 미확인입니다. 검색 기술 문제, 실제 URL 검사, 저장 및 공유 일정, 커뮤니티 참조, 계절과 여행 동선, 개선 이력과 원문을 확인한 뒤 별도로 판단합니다. 이 명령은 글을 삭제하거나 병합하지 않습니다.',
    '',
  ]
    .filter((line) => typeof line === 'string')
    .join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = '.private/reports/';
  const archive = 'archive-evidence/';
  function read(file: string) {
    return fs.existsSync(root + file) ? fs.readFileSync(root + file, 'utf8') : undefined;
  }
  function json(file: string) {
    const data = read(file);
    return data === undefined ? undefined : JSON.parse(data);
  }
  const report = archiveReview(
    getAllPosts().map((p) => getPostBySlug(p.slug)!),
    {
      coverage: json('search-coverage.json'),
      observation: json(archive + 'earlier-build.json'),
      sitemap: read(archive + 'public-sitemap.xml'),
      exception: json(archive + 'early-review.json'),
      audience: json(archive + 'search-and-audience.json'),
      tracking: json('url-tracking.json'),
      exportLinks: json('export-links-latest.json'),
    },
  );
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  const output = root + 'archive-review-latest';
  for (const [ext, data] of [
    ['.json', JSON.stringify(report, null, 2) + '\n'],
    ['.md', archiveSummary(report)],
  ]) {
    const file = output + ext;
    fs.writeFileSync(file + '.' + process.pid, data, { mode: 0o600 });
    fs.renameSync(file + '.' + process.pid, file);
  }
  console.log('Private review written to ' + output + '.md and .json');
}
