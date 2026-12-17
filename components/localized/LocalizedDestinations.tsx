import Link from 'next/link';
import { notFound } from 'next/navigation';
import hubStyles from '@/app/(english)/destinations/destinations.module.css';
import DiscoveryLink from '@/components/site/DiscoveryLink';
import Icon from '@/components/site/Icon';
import { destinationConnections, destinationPlanLabels, destinationPlans } from '@/data/localization/destination-plans';
import { destinationCopy, isLocalizedDestinationId, localizedDestinations } from '@/data/localization/destinations';
import { areaNames, libraryCopy } from '@/data/localization/library';
import { cityGuides } from '@/data/localization/postcards';
import { homeGuides, uiCopy } from '@/data/localization/ui';
import { destinationGuidePhoto, getDestinations } from '@/lib/destinations';
import { placesFor } from '@/lib/editorial';
import { googleMapsSearch } from '@/lib/google-maps';
import { LANGUAGES, localePath, type LocalizedLocale } from '@/lib/i18n';
import { getLocalizedGuides, getLocalizedLink } from '@/lib/localized-content';
import { mediaFor } from '@/lib/media';
import type { PostMetadata } from '@/lib/posts';
import { guideLabels } from './guide-copy';
import { LocalizedImage, LocalizedPhotoCredit } from './LocalizedPhoto';
import { LocalizedGallery } from './LocalizedPostcards';
import styles from './Localized.module.css';
import library from './Library.module.css';

type Destinations = ReturnType<typeof getDestinations>;

export function DestinationCards({ locale, regions, home = false }: { locale: LocalizedLocale; regions: Destinations; home?: boolean }) {
  const photos = regions.map(({ id, coverMediaId, name, nameKo, intro }) => {
    const native = isLocalizedDestinationId(id) ? localizedDestinations[id] : undefined;
    const link = getLocalizedLink(locale, `/destinations/${id}`);
    return {
      ...link,
      id,
      name: native?.name[locale] ?? name,
      nameKo,
      intro: native?.intro[locale] ?? intro,
      photo: mediaFor(native?.photoId ?? coverMediaId),
    };
  });
  return (
    <>
      <ul className={`home-destination-grid ${styles.destinationCards}`}>
        {photos.map(({ id, href, englishFallback, photo, name, nameKo, intro }) => {
          const card = (
            <>
                {photo && <LocalizedImage photo={photo} sizes="(max-width: 480px) 100vw, (max-width: 700px) 50vw, (max-width: 900px) 33vw, 305px" />}
                <div className={`home-destination-caption ${styles.destinationCaption}`}>
                  <span>
                    <strong lang={englishFallback ? 'en' : undefined}>{name}</strong>
                    {englishFallback && <small className={styles.fallback}><b lang="ko">{nameKo}</b> · {uiCopy[locale].english}</small>}
                    <span lang={englishFallback ? 'en' : undefined}>{intro}</span>
                  </span>
                  <Icon name="arrow" />
                </div>
            </>
          );
          return (
            <li key={id}>
              {home ? (
                <DiscoveryLink className="home-destination-card" href={`/destinations/${id}`} event="home_destination">
                  {card}
                </DiscoveryLink>
              ) : (
                <Link className="home-destination-card" href={href} hrefLang={englishFallback ? 'en' : undefined} prefetch={false}>
                  {card}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      <details className="home-photo-credits">
        <summary>{uiCopy[locale].photoCredit}</summary>
        <ul>
          {photos.map(({ id, photo, name, englishFallback }) => photo && (
            <li key={id}><span lang={englishFallback ? 'en' : undefined}>{name}</span> · <LocalizedPhotoCredit photo={photo} locale={locale} /></li>
          ))}
        </ul>
      </details>
    </>
  );
}

export function LocalizedDestinations({ locale }: { locale: LocalizedLocale }) {
  const t = uiCopy[locale];
  const destinations = getDestinations();
  const areas = [...new Set(destinations.map((city) => city.area))].map((area) => ({
    id: area.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name: areaNames[area][locale],
    regions: destinations.filter((city) => city.area === area),
  }));
  return (
    <div className={`wrap editorial-travel-surface ${hubStyles.directory} ${library.areas}`}>
      <header className={hubStyles.directoryIntro}>
        <h1 className={hubStyles.title}>{t.destinations}</h1>
        <p>{t.destinationIntro}</p>
        <nav className={`destination-area-jump ${hubStyles.areaJump}`} aria-label={libraryCopy(locale)('areas')}>
          {areas.map(({ id, name }) => <a key={id} href={`#${id}`}>{name}</a>)}
        </nav>
      </header>
      {areas.map(({ id, name, regions }) => (
        <section key={id} className="destination-area" aria-labelledby={id}>
          <h2 id={id} tabIndex={-1} className={hubStyles.sectionTitle}>{name}</h2>
          <DestinationCards locale={locale} regions={regions} />
        </section>
      ))}
    </div>
  );
}

export function LocalizedDestination({ locale, region }: { locale: LocalizedLocale; region: string }) {
  if (!isLocalizedDestinationId(region)) notFound();
  const destinations = getDestinations();
  const source = destinations.find(({ id }) => id === region);
  if (!source) notFound();

  const t = uiCopy[locale];
  const labels = guideLabels(locale);
  const plan = destinationPlans[region];
  const { name, intro, tip } = destinationCopy[region][locale];
  const postsBySlug = new Map(source.posts.map((post) => [post.slug, post]));
  const translations = new Map(getLocalizedGuides(locale).map((guide) => [guide.slug, guide]));
  const arrivalSlug = source.arrivalGuide ?? ('arrivalGuide' in plan ? plan.arrivalGuide : undefined);
  const arrival = arrivalSlug ? postsBySlug.get(arrivalSlug) : undefined;
  const ranked = (source.highlights ?? []).flatMap((slug) => {
    const post = postsBySlug.get(slug);
    return post ? [post] : [];
  });
  const rankedSlugs = new Set(ranked.map(({ slug }) => slug));
  const ordered = [...ranked, ...source.posts.filter(({ slug }) => !rankedSlugs.has(slug))];
  const translated = ordered.filter(({ slug }) => translations.has(slug));
  const english = ordered.filter(({ slug }) => !translations.has(slug));
  const recommended = [...translated, ...english].slice(0, 6);
  const recommendedSlugs = new Set(recommended.map(({ slug }) => slug));
  const moreTranslated = translated.filter(({ slug }) => !recommendedSlugs.has(slug));
  const more = english.filter(({ slug }) => !recommendedSlugs.has(slug));
  const places = placesFor([...plan.placeIds]);
  const evidence = [arrival, postsBySlug.get(plan.short.guide), postsBySlug.get(plan.day.guide)]
    .flatMap((post) => post?.editorial?.sources.slice(0, 2) ?? []);
  const sources = Array.from(new Map(evidence.map((item) => [item.url, item])).values());
  const dateLabel = new Intl.DateTimeFormat(LANGUAGES[locale].tag, { dateStyle: 'long', timeZone: 'UTC' });
  const onward = (source.onward ?? []).flatMap(({ regionId, reason }) => {
    const next = destinations.find(({ id, indexable }) => id === regionId && indexable);
    return next ? [{ next, reason }] : [];
  });

  function guideDetails(post: PostMetadata) {
    const translation = translations.get(post.slug);
    const knownCopy = homeGuides.find(({ slug }) => slug === post.slug);
    const { href, englishFallback } = getLocalizedLink(locale, `/blog/${post.slug}`);
    return {
      href,
      language: englishFallback ? 'en' : undefined,
      title: translation?.title ?? knownCopy?.title[locale] ?? post.title,
      summary: translation?.excerpt ?? knownCopy?.summary[locale] ?? post.excerpt,
      titleLanguage: translation || knownCopy ? undefined : 'en',
    };
  }

  function guideLink(post: PostMetadata) {
    const guide = guideDetails(post);
    return (
      <Link href={guide.href} hrefLang={guide.language} prefetch={false}>
        <span lang={guide.titleLanguage}>{guide.title}</span>
        {guide.language && <> <small className={styles.fallback}>({t.english})</small></>}
      </Link>
    );
  }

  return (
    <div className={`editorial-travel-surface ${styles.city}`}>
      <LocalizedGallery locale={locale} region={source} name={name} translations={translations} />
      <div className={`wrap ${hubStyles.hub}`}>
        <section className={hubStyles.plans} id="destination-guides" aria-labelledby="destination-guides-title">
          <header className={hubStyles.hubIntro}>
            <h2 className={hubStyles.sectionTitle} id="destination-guides-title">{cityGuides(name, locale)}</h2>
            <nav className={hubStyles.hubActions} aria-label={t.travelTips}>
              <Link href={localePath(locale, '/destinations')}>{t.destinations}</Link>
              {places.length > 0 && <a href="#destination-places">{t.places}</a>}
              {sources.length > 0 && <a href="#destination-sources">{destinationPlanLabels.sources[locale]}</a>}
              <a href="#travel-plans">{t.travelTips}<Icon name="next" /></a>
            </nav>
          </header>
          <div className={`guide-grid ${hubStyles.plansGrid}`}>
            {recommended.map((post) => {
              const guide = guideDetails(post);
              const cardPhoto = destinationGuidePhoto(post);
              return (
                <Link className={`guide-card ${hubStyles.hubCard}`} href={guide.href} hrefLang={guide.language} prefetch={false} key={post.slug}>
                  {cardPhoto && <LocalizedImage
                    className={hubStyles.cardPhoto}
                    photo={cardPhoto}
                    sizes="(max-width: 760px) 100vw, (max-width: 1039px) 50vw, (max-width: 1360px) 33vw, 420px"
                  />}
                  <div className={hubStyles.cardCopy}>
                    <h3><span lang={guide.titleLanguage}>{guide.title}</span>
                      {guide.language && <> <small className={styles.fallback}>({t.english})</small></>}
                    </h3>
                    <Icon name="arrow" />
                    {guide.summary && <p lang={guide.titleLanguage}>{guide.summary}</p>}
                  </div>
                </Link>
              );
            })}
          </div>
          {moreTranslated.length > 0 && <ul className={styles.guideLinks}>
            {moreTranslated.map((post) => <li key={post.slug}>{guideLink(post)}</li>)}
          </ul>}
          {more.length > 0 && <details className={`guide-directory ${hubStyles.moreGuides}`}>
            <summary>{destinationPlanLabels.more[locale]} ({more.length})</summary>
            <ul className={styles.guideLinks}>{more.map((post) => (
              <li key={post.slug}>{guideLink(post)}</li>
            ))}</ul>
          </details>}
          <p><Link prefetch={false} className={hubStyles.creditsLink} href={localePath(locale, '/blog')}>{t.listAll}</Link></p>
        </section>
        <section className={`article-body ${styles.planning}`} id="travel-plans" aria-labelledby="travel-tips-title">
          <h2 id="travel-tips-title">{t.travelTips}</h2>
          <p>{intro}</p>
          <p>{tip}</p>
          {arrival && <div>
            <h3>{destinationPlanLabels.arrival[locale]}</h3>
            <p>{guideLink(arrival)}</p>
          </div>}
          {(['short', 'day'] as const).map((key) => {
            const guide = postsBySlug.get(plan[key].guide);
            return (
              <div key={key}>
                <h3>{destinationPlanLabels[key][locale]}</h3>
                <p>{plan[key].text[locale]}</p>
                {guide && <p>{guideLink(guide)}</p>}
              </div>
            );
          })}
        </section>
        {places.length > 0 && <section className={`article-body ${styles.section}`} id="destination-places" aria-labelledby="destination-places-title">
          <h2 id="destination-places-title">{t.places}</h2>
          <p className="map-notice">{labels.checkEntrances}</p>
          <div className="place-list">{places.map((place) => {
            const coordinates = `${place.latitude},${place.longitude}`;
            const query = encodeURIComponent(place.naverMapQuery ?? place.nameKo);
            return (
              <article className="place-card" key={place.id}>
                <div>
                  <h3 lang="ko">{place.nameKo}</h3>
                  {place.address && <p lang="ko">{place.address}</p>}
                  <div className="place-actions">
                    <a href={`https://map.naver.com/p/search/${query}`} lang="ko">네이버 지도</a>
                    <a href={`https://map.kakao.com/link/map/${encodeURIComponent(place.nameKo)},${coordinates}`} lang="ko">카카오맵</a>
                    <a href={googleMapsSearch(coordinates)}>Google Maps</a>
                  </div>
                </div>
              </article>
            );
          })}</div>
        </section>}
        {sources.length > 0 && <section className={`source-box ${styles.section}`} id="destination-sources" aria-labelledby="destination-sources-title">
          <h2 id="destination-sources-title">{destinationPlanLabels.sources[locale]}</h2>
          <p>{t.standards} {labels.sourceTitles}</p>
          <ul>{sources.map((item) => (
            <li key={item.url}>
              <a href={item.url} lang="en">{item.title}</a>
              <p>{t.informationChecked}{' '}<time dateTime={item.checkedAt}>{dateLabel.format(new Date(item.checkedAt))}</time></p>
            </li>
          ))}</ul>
        </section>}
        {onward.length > 0 && <section className={`article-body ${styles.section}`} aria-labelledby="destination-onward-title">
          <h2 id="destination-onward-title">{t.onward}</h2>
          <ul className={styles.guideLinks}>{onward.map(({ next, reason }) => {
            const nextId = isLocalizedDestinationId(next.id) ? next.id : undefined;
            const localized = nextId ? destinationCopy[nextId][locale] : undefined;
            const context = nextId ? destinationConnections[`${region}:${nextId}`]?.[locale] : undefined;
            const { href, englishFallback } = getLocalizedLink(locale, `/destinations/${next.id}`);
            return (
              <li key={next.id}>
                <Link href={href} hrefLang={englishFallback ? 'en' : undefined}>
                  <span lang={localized ? undefined : 'en'}>{localized?.name ?? next.name}</span>
                  {!localized && <> <small className={styles.fallback}>({t.english})</small></>}
                </Link>
                <p lang={context ? undefined : 'en'}>{context ?? reason}</p>
              </li>
            );
          })}</ul>
        </section>}
      </div>
    </div>
  );
}
