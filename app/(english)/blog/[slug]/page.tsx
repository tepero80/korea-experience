import { GuideTools } from '@/components/localized-tools/GuideTools';
import { EditionLink } from '@/components/localized/Edition';
import {
  CategoryName,
  NavText,
  ReadingDate,
  ReadingNav,
  ReadingText,
  ReadingTime,
} from '@/components/localized/Reading';
import { notFound } from 'next/navigation';
import { getAllPosts, getPostBySlug, getRelatedPosts } from '@/lib/posts';
import { placesFor } from '@/lib/editorial';
import { guideMetadata, guideSchema, breadcrumbSchema, jsonLd } from '@/lib/seo';
import { SITE_CONFIG, PRACTICAL_TOOLS } from '@/lib/constants';
import { compileGuideContent } from '@/components/MDXContent';
import SaveButton from '@/components/site/SaveButton';
import ShareActions from '@/components/site/ShareActions';
import NextSteps from '@/components/site/NextSteps';
import Contents from '@/components/site/Contents';
import PlaceMap from '@/components/site/PlaceMap';
import PhotoCredit from '@/components/site/PhotoCredit';
import AdSlot from '@/components/site/AdSlot';
import { adSchedule, placementFor } from '@/lib/placements';
import GuideCommunity from '@/components/site/GuideCommunity';
import GuideSignals from '@/components/site/GuideSignals';
import DiscoveryLink from '@/components/site/DiscoveryLink';
import Icon from '@/components/site/Icon';
import { generatedArchiveCoverHash, mediaFor, mediaForSource } from '@/lib/media';
import { getDestinations } from '@/lib/destinations';
import { activeCampaigns, socialQueue } from '@/lib/social-queue';
import { isInRegion } from '@/lib/regions';
import PlaceDirections from '@/components/site/PlaceDirections';
import styles from './article-editorial.module.css';
type Params = Promise<{ slug: string }>;

const lastRideGuides = new Set([
  'seoul-new-years-eve-bosingak-or-ddp',
  'seoul-light-ddp-winter-night-route',
  'bosingak-night-bus-stops',
  'seoulcon-ddp-tickets-and-id',
  'seoul-plaza-ice-skating-booking-and-rentals',
]);
const flightGuides = new Set([
  'seoul-late-checkout-or-incheon-airport-day-room',
  'seoul-station-city-airport-checkin',
  'incheon-airport-survival-guide-2026',
  'airport-limousine-bus-vs-arex-express-train',
  'luggage-storage-in-seoul-and-incheon-airport',
]);
export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}
export const dynamicParams = false;
export async function generateMetadata({ params }: { params: Params }) {
  const p = getPostBySlug((await params).slug);
  return p ? guideMetadata(p) : { title: 'Guide not found', robots: { index: false } };
}
export default async function Guide({ params }: { params: Params }) {
  const post = getPostBySlug((await params).slug);
  if (!post) notFound();
  const e = post.editorial;
  const campaign = activeCampaigns(socialQueue).find(
    (entry) => entry.slug === post.slug && entry.approved === true && entry.rightsApproved === true,
  );
  const placement = placementFor(post, adSchedule.sponsors, adSchedule.trial);
  const compiled = await compileGuideContent(
    post.content,
    placement && placement.kind !== 'sponsor'
      ? { before: placement.heading, content: <AdSlot placement={placement} inline /> }
      : undefined,
  );
  const hero = mediaFor(e?.heroMediaId) || mediaForSource(post.image);
  const generatedArchiveCover = Boolean(generatedArchiveCoverHash(post.slug, post.image));
  const heroCaption = e?.heroCaption ?? hero?.caption;
  const related = getRelatedPosts(post.slug, 3);
  const places = placesFor(e?.placeIds || []);
  const tools = PRACTICAL_TOOLS.filter((t) => e?.tools.includes(t.href.split('/').pop()!));
  const lastRide = lastRideGuides.has(post.slug);
  const firstTripGuide = post.slug === 'first-trip-to-korea-planning-guide';
  const openingPlaces = places.slice(0, 2);
  const destinations = e?.regions.length
    ? getDestinations().filter((region) => isInRegion(e.regions, region.id))
    : [];
  const regionalLinks = destinations.map((region) => (
    <li key={region.id}>
      <DiscoveryLink event="guide_destination" href={`/destinations/${region.id}`}>
        <span>
          <strong>
            <ReadingText name="explore" values={{ city: region.name }} />
          </strong>
          <span>
            <ReadingText name="cityTopics" />
          </span>
        </span>
        <Icon name="next" />
      </DiscoveryLink>
    </li>
  ));
  const breadcrumb = breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Guides', path: '/blog' },
    { name: post.category, path: `/blog/category/${post.categoryId}` },
    { name: post.title, path: `/blog/${post.slug}` },
  ]);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd([guideSchema(post), breadcrumb]) }}
      />
      <GuideSignals id={post.id} category={post.categoryId} />
      <div className={`article-shell editorial-travel-surface ${styles.shell}`}>
        <div className={styles.mast}>
          <div className="wrap">
            <div className={styles.utility}>
              <ReadingNav className="breadcrumbs" label="breadcrumb">
                <EditionLink href="/">
                  <NavText name="home" />
                </EditionLink>
                <span>/</span>
                <EditionLink href="/blog">
                  <NavText name="guides" />
                </EditionLink>
                <span>/</span>
                <EditionLink href={`/blog/category/${post.categoryId}`}>
                  <CategoryName id={post.categoryId} />
                </EditionLink>
              </ReadingNav>
            </div>
            <div className={e ? `article-opening ${styles.opening}` : styles.opening}>
              <div className={styles.copy}>
                <header className="article-header" data-campaign-id={campaign?.contentId}>
                  <div className="eyebrow">
                    <span className={styles.category}>
                      <CategoryName id={post.categoryId} />
                    </span>
                    <span>
                      <ReadingText name={e ? 'reviewed' : 'archive'} />
                    </span>
                  </div>
                  <h1>{post.title}</h1>
                  {!e ? <p className="article-deck">{post.excerpt}</p> : null}
                  <div className="article-byline">
                    <EditionLink href="/editorial-policy">
                      <ReadingText name="editor" />
                    </EditionLink>
                    {post.readTime && (
                      <span>
                        <ReadingTime text={post.readTime} />
                      </span>
                    )}
                    <ReadingDate
                      date={post.checkedAt ?? post.date}
                      label={post.checkedAt ? 'verifiedDate' : 'archiveDate'}
                    />
                  </div>
                  {!e ? (
                    <aside className="archive-notice">
                      <strong>
                        <ReadingText name="reviewPending" />
                      </strong>
                      <p>
                        <ReadingText name="reviewWarning" />{' '}
                        <EditionLink href="/editorial-policy">
                          <ReadingText name="reviewPolicy" />
                        </EditionLink>
                      </p>
                    </aside>
                  ) : null}
                  {!e ? (
                    <div className="article-actions no-print">
                      <SaveButton
                        id={post.id}
                        slug={post.slug}
                        title={post.title}
                        category={post.category}
                        categoryId={post.categoryId}
                      />
                      <a href="#share-guide" className="action-button">
                        <ReadingText name="shareGuide" />
                      </a>
                      {places.length ? (
                        <a href="#places-and-map" className="action-button">
                          <ReadingText name="places" />
                        </a>
                      ) : null}
                      <a className="action-button" href="#guide-planning-links">
                        <ReadingText name="nextStop" />
                      </a>
                    </div>
                  ) : null}
                </header>
                {e ? (
                  <section className="answer-box" aria-labelledby="quick-answer">
                    <h2 id="quick-answer">{e.quickTitle || <ReadingText name="quick" />}</h2>
                    <p className="opening-answer">{e.answer}</p>
                    <div className="article-actions no-print">
                      <SaveButton
                        id={post.id}
                        slug={post.slug}
                        title={post.title}
                        category={post.category}
                        categoryId={post.categoryId}
                      />
                      {places.length ? (
                        <a href="#places-and-map" className="action-button">
                          <ReadingText name="places" />
                        </a>
                      ) : null}
                      <a href="#share-guide" className="action-button">
                        <ReadingText name="share" />
                      </a>
                    </div>
                    <div className="answer-navigation no-print">
                      {lastRide || flightGuides.has(post.slug) ? (
                        <DiscoveryLink
                          event="guide_leave_by"
                          href={lastRide ? '/tools/leave-by#last-ride' : '/tools/leave-by'}
                          className="text-link"
                        >
                          <Icon name="clock" />
                          {lastRide
                            ? 'Plan for your last ride'
                            : 'Calculate when to leave for Incheon'}
                        </DiscoveryLink>
                      ) : null}
                      <a className="text-link" href="#guide-details">
                        <ReadingText name="steps" /> <span aria-hidden="true">↓</span>
                      </a>
                      <a className="text-link" href="#guide-planning-links">
                        <ReadingText name="nextStop" /> <span aria-hidden="true">↓</span>
                      </a>
                    </div>
                    <details className="answer-conditions">
                      <summary>
                        <ReadingText name={e.quickChoices?.length ? 'compare' : 'when'} />
                      </summary>
                      {e.quickChoices?.length ? (
                        <ul className="quick-choices">
                          {e.quickChoices.map((c) => (
                            <li key={c.label}>
                              <strong>{c.label}</strong>
                              <span>{c.detail}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      <p>
                        <strong>
                          <ReadingText name="forWhom" />
                        </strong>{' '}
                        {e.forWhom}
                      </p>
                      {e.conditions.length ? (
                        <ul>
                          {e.conditions.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      ) : null}
                    </details>
                  </section>
                ) : null}
              </div>
              {post.image || openingPlaces.length ? (
                <div className={styles.leadVisual}>
                  {post.image ? (
                    <figure
                      className="article-cover"
                      style={
                        hero && hero.height > hero.width
                          ? {
                              maxWidth: `calc(${hero.width / hero.height} * 35rem + 2 * var(--frame))`,
                            }
                          : undefined
                      }
                    >
                      <img
                        src={post.image}
                        srcSet={hero?.srcSet}
                        sizes="(max-width: 700px) calc(100vw - 60px), (max-width: 760px) calc(100vw - 100px), (max-width: 1360px) calc(45vw - 40px), 576px"
                        style={{
                          objectPosition: hero?.focal,
                          objectFit: hero ? 'contain' : 'cover',
                        }}
                        alt={
                          generatedArchiveCover
                            ? `AI-generated illustration for ${post.title}`
                            : hero?.alt ||
                              e?.imageCredit?.title ||
                              `${post.title} — illustrative archive cover`
                        }
                        width={hero?.width || 1280}
                        height={hero?.height || 720}
                        fetchPriority="high"
                      />
                      <figcaption>
                        {heroCaption ? <p className="hero-caption">{heroCaption}</p> : null}
                        <PhotoCredit credit={e?.imageCredit || hero?.credit} />
                        {generatedArchiveCover ? (
                          <p className="photo-credit">
                            AI-generated archive illustration. Use current visitor information to
                            identify places and access points.
                          </p>
                        ) : !e?.imageCredit && !hero?.credit ? (
                          <p className="photo-credit">
                            Archive cover: its origin and accuracy as a real view of this place have
                            not been verified.
                          </p>
                        ) : null}
                      </figcaption>
                    </figure>
                  ) : null}
                  {openingPlaces.length ? (
                    <section className={styles.route} aria-labelledby="route-heading">
                      <h2 id="route-heading">
                        <ReadingText name="addresses" />
                      </h2>
                      <ul>
                        {openingPlaces.map((place) => (
                          <li key={place.id}>
                            <div className={styles.routePlace}>
                              <strong>{place.name}</strong>
                              <span lang="ko">{place.address || place.nameKo}</span>
                            </div>
                            <div className={styles.routeMaps}>
                              <PlaceDirections place={place} />
                            </div>
                          </li>
                        ))}
                      </ul>
                      <a className={styles.mapLink} href="#places-and-map">
                        <ReadingText name="allStops" /> <span aria-hidden="true">↓</span>
                      </a>
                    </section>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
        <div className="wrap">
          <div className="article-layout" id="guide-details">
            <aside className="article-toc">
              <Contents headings={compiled.headings} />
            </aside>
            <div className="article-reading">
              <article className="article-body">{compiled.content}</article>
              <ReadingNav
                className="article-destinations no-print"
                label="destGuides"
                id="guide-planning-links"
                tabIndex={-1}
              >
                <h2>
                  <ReadingText name="continue" />
                </h2>
                <ul className="article-discovery-links">
                  {!firstTripGuide && regionalLinks}
                  {!firstTripGuide ? (
                    <li>
                      <DiscoveryLink
                        event="guide_first_trip"
                        href="/blog/first-trip-to-korea-planning-guide"
                      >
                        <span>
                          <strong>
                            <ReadingText name="firstTrip" />
                          </strong>
                          <span>
                            <ReadingText name="firstHint" />
                          </span>
                        </span>
                        <Icon name="next" />
                      </DiscoveryLink>
                    </li>
                  ) : null}
                  <li>
                    <DiscoveryLink event="guide_destinations" href="/destinations">
                      <span>
                        <strong>
                          <ReadingText name="allDestinations" />
                        </strong>
                        <span>
                          <ReadingText name="compareCities" />
                        </span>
                      </span>
                      <Icon name="next" />
                    </DiscoveryLink>
                  </li>
                  {firstTripGuide ? (
                    <li>
                      <DiscoveryLink
                        event="guide_more_planning"
                        href="/blog/category/plan-your-trip"
                      >
                        <span>
                          <strong>
                            <ReadingText name="morePlanning" />
                          </strong>
                          <span>
                            <ReadingText name="checklists" />
                          </span>
                        </span>
                        <Icon name="next" />
                      </DiscoveryLink>
                    </li>
                  ) : null}
                  {firstTripGuide && regionalLinks}
                </ul>
              </ReadingNav>
              <AdSlot key={post.id} placement={placement} />
              <PlaceMap places={places} guideId={post.id} />
              {e?.sources.length ? (
                <section className="source-box" id="sources-and-checks">
                  <p className="eyebrow">
                    <ReadingText name="sourcesIntro" />
                  </p>
                  <h2>
                    <ReadingText name="sources" />
                  </h2>
                  <p>
                    <ReadingDate date={e.checkedAt} label="sourceNote" />
                  </p>
                  <ol>
                    {e.sources.map((s) => (
                      <li key={s.id}>
                        <a href={s.url} target="_blank" rel="noopener noreferrer">
                          {s.title} ↗
                        </a>
                        <p>
                          <ReadingDate label="verified" date={s.checkedAt} />
                        </p>
                      </li>
                    ))}
                  </ol>
                  <EditionLink href="/contact" className="text-link">
                    <ReadingText name="spotted" /> ↗
                  </EditionLink>
                </section>
              ) : null}
              {post.legacyCategory === 'Medical Tourism' ? (
                <aside className="archive-notice">
                  <strong>Medical information</strong>
                  <p>
                    General information only. Seek qualified professional advice about your own
                    circumstances. For an emergency in Korea call 119.
                  </p>
                </aside>
              ) : null}
              <div className="article-dates">
                <ReadingDate
                  date={post.date}
                  label={post.publicationStatus === 'verified-release' ? 'published' : 'recorded'}
                />
                {post.updated ? <ReadingDate label="updated" date={post.updated} /> : null}
                <EditionLink href="/editorial-policy">
                  <ReadingText name="policy" />
                </EditionLink>
              </div>
            </div>
          </div>
          {tools.length ? (
            <section className="guide-tools">
              <p className="eyebrow">
                <ReadingText name="useGuide" />
              </p>
              <h2>
                <ReadingText name="relatedTools" />
              </h2>
              <GuideTools tools={tools} />
            </section>
          ) : null}
          <NextSteps current={post} posts={related} />
          <div id="share-guide">
            <ShareActions
              id={post.id}
              title={post.title}
              url={`${SITE_CONFIG.url}/blog/${post.slug}`}
              summary={post.excerpt}
              facts={e?.shareFacts || []}
              checkedAt={post.checkedAt}
              category={post.category}
            />
          </div>
          <GuideCommunity key={post.id} id={post.id} slug={post.slug} />
          <section className="correction-callout">
            <h2>
              <ReadingText name="correction" />
            </h2>
            <p>
              <ReadingText name="correctionNote" />
            </p>
            <div className="button-row">
              <EditionLink href="/contact" className="text-link">
                <ReadingText name="send" /> ↗
              </EditionLink>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
