import { toString } from 'hast-util-to-string';
import Link from 'next/link';
import { compileMDX } from 'next-mdx-remote/rsc';
import type { ComponentProps } from 'react';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import articleStyles from '@/app/(english)/blog/[slug]/article-editorial.module.css';
import AdSlot from '@/components/site/AdSlot';
import DiscoveryLink from '@/components/site/DiscoveryLink';
import GuideSignals from '@/components/site/GuideSignals';
import { PlaceActions, TripBoardLink } from '@/components/site/PlaceMap';
import ShareActions from '@/components/site/ShareActions';
import TrackedLink from '@/components/site/TrackedLink';
import { homeCategories } from '@/data/localization/home';
import { readingCopy } from '@/data/localization/reading';
import SaveButton from '@/components/site/SaveButton';
import { navCopy } from '@/data/localization/navigation';
import { photoCopy } from '@/data/localization/postcards';
import { destinationCopy, isLocalizedDestinationId } from '@/data/localization/destinations';
import { uiCopy } from '@/data/localization/ui';
import { PRACTICAL_TOOLS, SITE_CONFIG } from '@/lib/constants';
import type { Place } from '@/lib/content-types';
import { placesFor } from '@/lib/editorial';
import { googleMapsSearch } from '@/lib/google-maps';
import { LANGUAGES, localePath, type LocalizedLocale } from '@/lib/i18n';
import {
  getLocalizedGuide,
  isLocalizationPreview,
  getLocalizedLink,
  type LocalizedGuide as Guide,
} from '@/lib/localized-content';
import { guideHeroPhotograph, mediaFor } from '@/lib/media';
import { getRelatedPosts } from '@/lib/posts';
import { guideLabels, guideOverview, guideToolTitles } from './guide-copy';
import { localizedMarkdownOnly } from './guide-mdx';
import { LocalizedImage, LocalizedPhotoCredit } from './LocalizedPhoto';
import styles from './Localized.module.css';

function isEnglishResource(href: string) {
  // These forms identify an English endpoint. Other sources may be multilingual.
  if (!/^https?:\/\//i.test(href)) return false;
  const url = URL.parse(href);
  if (!url) return false;
  return (
    url.hostname.startsWith('english.') ||
    /^\/(?:en|eng|en-us)(?:\/|$)/i.test(url.pathname) ||
    ['locale', 'lang', 'lang_cd', 'LANG_TYPE'].some((key) =>
      /^(?:e|en|eng|en-us)$/i.test(url.searchParams.get(key) ?? ''),
    )
  );
}

function localizedAnchor(
  { href, children, ...props }: ComponentProps<'a'>,
  locale: LocalizedLocale,
) {
  if (!href || !/^(?:#|\/(?!\/)|https?:\/\/|mailto:|tel:)/i.test(href))
    return <span>{children}</span>;
  const link = getLocalizedLink(locale, href);
  const english = link.englishFallback || isEnglishResource(href);
  return (
    <a {...props} href={link.href} hrefLang={english ? 'en' : undefined}>
      {children}
      {english && (
        <>
          {' '}
          <small className={styles.fallback}>({uiCopy[locale].english})</small>
        </>
      )}
    </a>
  );
}

function GuideLink({ locale, ...props }: ComponentProps<'a'> & { locale: LocalizedLocale }) {
  return localizedAnchor(props, locale);
}

function MapLinks({ place }: { place: Place }) {
  const coordinates = `${place.latitude},${place.longitude}`;
  const query = encodeURIComponent(place.naverMapQuery ?? place.nameKo);
  const name = encodeURIComponent(place.nameKo);
  return (
    <>
      <a href={`https://map.naver.com/p/search/${query}`} lang="ko">
        네이버 지도
      </a>
      <a href={`https://map.kakao.com/link/map/${name},${coordinates}`} lang="ko">
        카카오맵
      </a>
      <a href={googleMapsSearch(coordinates)}>Google Maps</a>
    </>
  );
}

export default async function LocalizedGuide({ guide }: { guide: Guide }) {
  const { locale, post, slug } = guide;
  const t = uiCopy[locale];
  const nav = navCopy(locale);
  const labels = guideLabels(locale);
  const overview = guideOverview(slug, locale);
  const editorial = post.editorial;
  const places = placesFor(editorial?.placeIds ?? []);
  const regions = editorial?.regions.filter(isLocalizedDestinationId) ?? [];
  const recommendations = getRelatedPosts(slug, 3);
  const tools = PRACTICAL_TOOLS.filter((tool) =>
    editorial?.tools.includes(tool.href.slice('/tools/'.length)),
  );
  const hero = guideHeroPhotograph(editorial?.heroMediaId, post.image);
  const heroCopy = hero && photoCopy(hero.id, locale);
  const home = localePath(locale, '/');
  const isPublishedGuide = !isLocalizationPreview() && guide.status === 'approved';
  const saveActions = (
    <div className="article-actions no-print">
      <SaveButton
        id={post.id}
        slug={post.slug}
        title={post.title}
        category={post.category}
        categoryId={post.categoryId}
      />
      <a href={localePath(locale, '/saved')} className="action-button">
        {nav('saved')}
      </a>
      {isPublishedGuide && (
        <a className="action-button" href="#share-guide">
          {readingCopy(locale)('share')}
        </a>
      )}
    </div>
  );
  const dateLabel = new Intl.DateTimeFormat(LANGUAGES[locale].tag, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  const headings: { text: string; id: string }[] = [];
  const collectHeadings = () => (tree: Parameters<typeof toString>[0]) => {
    function visit(node: Parameters<typeof toString>[0]) {
      if (
        node.type === 'element' &&
        node.tagName === 'h2' &&
        typeof node.properties.id === 'string'
      ) {
        headings.push({ text: toString(node), id: node.properties.id });
      }
      if ('children' in node) node.children.forEach(visit);
    }
    visit(tree);
  };

  const { content } = await compileMDX({
    source: guide.body,
    options: {
      blockJS: true,
      blockDangerousJS: true,
      mdxOptions: {
        remarkPlugins: [remarkGfm, localizedMarkdownOnly],
        rehypePlugins: [rehypeSlug, collectHeadings],
      },
    },
    components: {
      a: (props) => localizedAnchor(props, locale),
      table: (props) => (
        <div className={styles.table}>
          <table {...props} />
        </div>
      ),
      GuidePhoto: ({ id, caption }: { id: string; caption: string }) => {
        const photo = mediaFor(id);
        const copy = photoCopy(id, locale);
        if (!photo) throw Error(`Unknown localized guide photo ${id}`);
        return (
          <figure className={`guide-photo ${styles.guideFigure}`}>
            <LocalizedImage
              photo={photo}
              alt={copy?.alt ?? photo.alt}
              lang={copy ? undefined : 'en'}
              sizes="(max-width: 760px) 100vw, 680px"
            />
            <figcaption>
              <span>{caption}</span>
              <LocalizedPhotoCredit photo={photo} locale={locale} />
            </figcaption>
          </figure>
        );
      },
    },
  });

  const shareDetails = overview
    ? [
        overview.answer,
        ...overview.conditions,
        ...overview.choices.map(({ label, detail }) => label + ' · ' + detail),
      ]
    : headings.map(({ text }) => text);
  return (
    <article
      className={`article-shell editorial-travel-surface ${articleStyles.shell} ${styles.guide}`}
    >
      <div className={articleStyles.mast}>
        <div className="wrap">
          <div className={articleStyles.utility}>
            <nav className="breadcrumbs" aria-label={nav('breadcrumb')}>
              <Link href={home}>{t.home}</Link>
              <span aria-hidden="true">/</span>
              <Link prefetch={false} href={localePath(locale, '/blog')}>
                {nav('guides')}
              </Link>
            </nav>
          </div>
          <div className={articleStyles.opening}>
            <div className={articleStyles.copy}>
              <header className={`article-header ${styles.localizedTitle}`}>
                <h1>{guide.title}</h1>
                <p className="article-deck">{guide.excerpt}</p>
                <div className="article-byline">
                  {post.checkedAt && (
                    <span>
                      {t.informationChecked}{' '}
                      <time dateTime={post.checkedAt}>
                        {dateLabel.format(new Date(post.checkedAt))}
                      </time>
                    </span>
                  )}
                  <Link href={`/blog/${slug}`} hrefLang="en">
                    {t.readEnglish}
                  </Link>
                </div>
                {!overview && saveActions}
              </header>
              {overview && (
                <section className="answer-box" aria-labelledby="quick-answer">
                  <h2 id="quick-answer">{overview.title ?? labels.quickAnswer}</h2>
                  <p className="opening-answer">{overview.answer}</p>
                  {saveActions}
                  {(overview.choices.length > 0 || overview.conditions.length > 0) && (
                    <details className="answer-conditions">
                      <summary>
                        {overview.choices.length ? labels.choices : labels.conditions}
                      </summary>
                      {overview.choices.length > 0 && (
                        <ul className="quick-choices">
                          {overview.choices.map(({ label, detail }) => (
                            <li key={label}>
                              <strong>{label}</strong>
                              <span>{detail}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {overview.conditions.length > 0 && (
                        <ul>
                          {overview.conditions.map((condition) => (
                            <li key={condition}>{condition}</li>
                          ))}
                        </ul>
                      )}
                    </details>
                  )}
                </section>
              )}
            </div>
            {hero && (
              <div className={articleStyles.leadVisual}>
                <figure className="article-cover" lang={heroCopy ? undefined : 'en'}>
                  <LocalizedImage
                    photo={hero}
                    alt={heroCopy?.alt ?? hero.alt}
                    prominent
                    sizes="(max-width: 760px) 100vw, (max-width: 1360px) 45vw, 600px"
                  />
                  <figcaption className="photo-credit" lang={LANGUAGES[locale].tag}>
                    <LocalizedPhotoCredit photo={hero} locale={locale} />
                  </figcaption>
                </figure>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className={`wrap ${styles.guideWrap}`}>
        <div className="article-body">
          <nav className="answer-navigation" aria-label={labels.guideLinks}>
            {headings.length > 0 && <a href="#guide-details">{labels.contents}</a>}
            {places.length > 0 && <a href="#places-and-map">{t.places}</a>}
            {!!editorial?.sources.length && <a href="#sources-and-checks">{labels.sources}</a>}
            <a href="#guide-planning-links">{labels.continuePlanning}</a>
          </nav>
          {places.length > 0 && (
            <section aria-labelledby="guide-directions-title">
              <h2 id="guide-directions-title">{labels.directions}</h2>
              <ul className={styles.guideLinks}>
                {places.slice(0, 2).map((place) => (
                  <li key={place.id}>
                    <a href={`#guide-place-${place.id}`} lang="ko">
                      {place.nameKo}
                    </a>
                    {place.address && (
                      <>
                        {' '}
                        · <span lang="ko">{place.address}</span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {headings.length > 1 && (
            <details className="contents-box" id="guide-details">
              <summary>{labels.contents}</summary>
              <nav aria-label={labels.contents}>
                <ol>
                  {headings.map(({ id, text }) => (
                    <li key={id}>
                      <a href={`#${id}`}>{text}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            </details>
          )}
        </div>
        <div className="article-body" data-guide-body id={headings.length === 1 ? 'guide-details' : undefined}>
          {isPublishedGuide && <GuideSignals id={post.id} category={post.categoryId} />}
          {content}
        </div>
        {places.length > 0 && (
          <section
            className={`article-body ${styles.section}`}
            id="places-and-map"
            tabIndex={-1}
            aria-labelledby="guide-places-title"
          >
            <h2 id="guide-places-title">{t.places}</h2>
            <p className="map-notice">{labels.checkEntrances}</p>
            <div className="place-list">
              {places.map((place) => (
                <article className="place-card" key={place.id}>
                  <div>
                    <h3 id={`guide-place-${place.id}`} lang="ko">
                      {place.nameKo}
                    </h3>
                    {place.address && <p lang="ko">{place.address}</p>}
                    <PlaceActions
                      guideId={post.id}
                      place={{
                        id: place.id,
                        name: place.name,
                        nameKo: place.nameKo,
                        address: place.address,
                      }}
                    >
                      <MapLinks place={place} />
                      {place.officialUrl && (
                        <GuideLink locale={locale} href={place.officialUrl}>
                          {labels.officialSite}
                        </GuideLink>
                      )}
                      {place.visitorUrl && place.visitorUrl !== place.officialUrl && (
                        <GuideLink locale={locale} href={place.visitorUrl}>
                          {labels.visitorInfo}
                        </GuideLink>
                      )}
                      {!place.visitorUrl &&
                        place.addressSource &&
                        place.addressSource !== place.officialUrl && (
                          <GuideLink locale={locale} href={place.addressSource}>
                            {labels.addressSource}
                          </GuideLink>
                        )}
                      {place.accessibilityUrl && (
                        <GuideLink locale={locale} href={place.accessibilityUrl}>
                          {labels.accessibility}
                        </GuideLink>
                      )}
                    </PlaceActions>
                    {(place.description || place.accessibilityNote) && (
                      <details>
                        <summary>
                          {labels.placeNotes} ({t.english})
                        </summary>
                        {place.description && <p lang="en">{place.description}</p>}
                        {place.accessibilityNote && <p lang="en">{place.accessibilityNote}</p>}
                      </details>
                    )}
                  </div>
                </article>
              ))}
            </div>
            <TripBoardLink />
          </section>
        )}
        {!!editorial?.sources.length && (
          <section
            className={`source-box ${styles.section}`}
            id="sources-and-checks"
            aria-labelledby="guide-sources-title"
          >
            <h2 id="guide-sources-title">{labels.sources}</h2>
            <p>
              {t.standards} {labels.sourceTitles}
            </p>
            <ol>
              {editorial.sources.map((source) => (
                <li key={source.id}>
                  <GuideLink locale={locale} href={source.url}>
                    <span lang="en">{source.title}</span>
                  </GuideLink>
                  <p>
                    {t.informationChecked}{' '}
                    <time dateTime={source.checkedAt}>
                      {dateLabel.format(new Date(source.checkedAt))}
                    </time>
                  </p>
                </li>
              ))}
            </ol>
            <GuideLink locale={locale} href="/contact">
              {labels.reportCorrection}
            </GuideLink>
          </section>
        )}
        <nav
          className={`article-body ${styles.section}`}
          id="guide-planning-links"
          aria-labelledby="guide-next-title"
        >
          <h2 id="guide-next-title">{labels.continuePlanning}</h2>
          <ul className={styles.guideLinks}>
            {slug === 'first-trip-to-korea-planning-guide' ? (
              <li>
                <DiscoveryLink event="guide_more_planning" href="/blog/category/plan-your-trip">
                  {readingCopy(locale)('morePlanning')}
                </DiscoveryLink>
              </li>
            ) : (
              <li>
                <DiscoveryLink event="guide_first_trip" href="/blog/first-trip-to-korea-planning-guide">
                  {t.firstTrip}
                  {!getLocalizedGuide(locale, 'first-trip-to-korea-planning-guide') && (
                    <> <small className={styles.fallback}>({t.english})</small></>
                  )}
                </DiscoveryLink>
              </li>
            )}
            {regions.map((region) => (
              <li key={region}>
                <DiscoveryLink event="guide_destination" href={`/destinations/${region}`}>
                  {destinationCopy[region][locale].name}
                </DiscoveryLink>
              </li>
            ))}
            <li>
              <DiscoveryLink event="guide_destinations" href="/destinations">
                {labels.allDestinations}
              </DiscoveryLink>
            </li>
          </ul>
          {tools.length > 0 && (
            <>
              <h3>{t.tools}</h3>
              <ul className={styles.guideLinks}>
                {tools.map((tool) => (
                  <li key={tool.href}>
                    <GuideLink locale={locale} href={tool.href}>
                      {guideToolTitles[tool.href]?.[locale] ?? <span lang="en">{tool.title}</span>}
                    </GuideLink>
                  </li>
                ))}
              </ul>
            </>
          )}
          {recommendations.length > 0 && (
            <>
              <h3>{labels.related}</h3>
              <ul className={styles.guideLinks}>
                {recommendations.map((next) => {
                  const translation = getLocalizedGuide(locale, next.slug);
                  const relation = editorial?.relations.find((r) => r.slug === next.slug);
                  return (
                    <li key={next.id}>
                      <TrackedLink
                        href={`/blog/${next.slug}`}
                        from={post.id}
                        to={next.id}
                        relation={relation?.type ?? 'context'}
                      >
                        {translation?.title ?? (
                          <>
                            <span lang="en">{next.title}</span>{' '}
                            <small className={styles.fallback}>({t.english})</small>
                          </>
                        )}
                      </TrackedLink>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </nav>
        {isPublishedGuide && <AdSlot key={post.id} />}
        {isPublishedGuide && (
          <div id="share-guide">
            <ShareActions
              id={post.id}
              locale={locale}
              category={homeCategories[post.categoryId].title[locale]}
              title={guide.title}
              summary={guide.excerpt}
              url={SITE_CONFIG.url + localePath(locale, '/blog/' + slug)}
              facts={shareDetails.slice(0, 3)}
              checkedAt={post.checkedAt}
            />
          </div>
        )}
      </div>
    </article>
  );
}
