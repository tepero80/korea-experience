import Link from 'next/link';
import { notFound } from 'next/navigation';
import Icon from '@/components/site/Icon';
import { destinationCopy, isLocalizedDestinationId, localizedDestinations, LOCALIZED_DESTINATION_IDS } from '@/data/localization/destinations';
import { homeGuides, uiCopy } from '@/data/localization/ui';
import { getDestinations } from '@/lib/destinations';
import { localePath, type LocalizedLocale } from '@/lib/i18n';
import { getLocalizedGuides, getLocalizedLink } from '@/lib/localized-content';
import { mediaFor } from '@/lib/media';
import { LocalizedImage, LocalizedPhotoCredit } from './LocalizedPhoto';
import styles from './Localized.module.css';

export function DestinationCards({ locale }: { locale: LocalizedLocale }) {
  const photos = LOCALIZED_DESTINATION_IDS.map((id) => ({ id, photo: mediaFor(localizedDestinations[id].photoId) }));
  return (
    <>
      <ul className="home-destination-grid">
        {photos.map(({ id, photo }) => {
          const { name, intro } = destinationCopy[id][locale];
          return (
            <li key={id}>
              <Link className="home-destination-card" href={localePath(locale, `/destinations/${id}`)}>
                {photo && <LocalizedImage photo={photo} sizes="(max-width: 700px) 50vw, (max-width: 900px) 33vw, 305px" />}
                <div className={`home-destination-caption ${styles.destinationCaption}`}>
                  <span><strong>{name}</strong><span>{intro}</span></span>
                  <Icon name="arrow" />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      <details className="home-photo-credits">
        <summary>{uiCopy[locale].photoCredit}</summary>
        <ul>
          {photos.map(({ id, photo }) => photo && (
            <li key={id}>{destinationCopy[id][locale].name} · <LocalizedPhotoCredit photo={photo} locale={locale} /></li>
          ))}
        </ul>
      </details>
    </>
  );
}

export function LocalizedDestinations({ locale }: { locale: LocalizedLocale }) {
  const t = uiCopy[locale];
  return (
    <div className="wrap editorial-travel-surface">
      <header className={`article-header ${styles.intro} ${styles.localizedTitle}`}>
        <h1>{t.destinations}</h1>
        <p className="article-deck">{t.destinationIntro}</p>
      </header>
      <DestinationCards locale={locale} />
    </div>
  );
}

export function LocalizedDestination({ locale, region }: { locale: LocalizedLocale; region: string }) {
  if (!isLocalizedDestinationId(region)) notFound();
  const source = getDestinations().find(({ id }) => id === region);
  if (!source) notFound();

  const t = uiCopy[locale];
  const { name, intro, tip } = destinationCopy[region][locale];
  const photo = mediaFor(localizedDestinations[region].photoId);
  const postSlugs = new Set(source.posts.map(({ slug }) => slug));
  const local = getLocalizedGuides(locale).filter(({ slug }) => postSlugs.has(slug));
  const localSlugs = new Set(local.map(({ slug }) => slug));
  const fallback = homeGuides.filter(({ slug }) => postSlugs.has(slug) && !localSlugs.has(slug));
  const onward = (source.onward ?? []).map(({ regionId }) => regionId).filter(isLocalizedDestinationId);

  return (
    <div className={`wrap editorial-travel-surface ${styles.guideWrap}`}>
      <nav className="breadcrumbs" aria-label={t.destinations}><Link href={localePath(locale, '/destinations')}>{t.destinations}</Link></nav>
      <header className={`article-header ${styles.localizedTitle}`}>
        <h1>{name}</h1>
        <p className="article-deck">{intro}</p>
      </header>
      {photo && <figure className={styles.guideFigure}>
        <LocalizedImage photo={photo} prominent sizes="(max-width: 760px) 100vw, 900px" />
        <figcaption><LocalizedPhotoCredit photo={photo} locale={locale} /></figcaption>
      </figure>}
      <section className="article-body" aria-labelledby="travel-tips-title">
        <h2 id="travel-tips-title">{t.travelTips}</h2>
        <p>{tip}</p>
      </section>
      <section className={`article-body ${styles.section}`} aria-labelledby="destination-guides-title">
        <h2 id="destination-guides-title">{t.guides}</h2>
        <ul className={styles.guideLinks}>
          {local.map(({ slug, title }) => <li key={slug}><Link href={localePath(locale, `/blog/${slug}`)}>{title}</Link></li>)}
          {fallback.map(({ slug, title }) => {
            const { href } = getLocalizedLink(locale, `/blog/${slug}`);
            return <li key={slug}><Link href={href} hrefLang="en">{title[locale]} <small className={styles.fallback}>{t.english}</small></Link></li>;
          })}
          <li><Link href={`/destinations/${region}`} hrefLang="en">{t.browseEnglish}</Link></li>
        </ul>
      </section>
      {onward.length > 0 && <section className={`article-body ${styles.section}`} aria-labelledby="destination-onward-title">
        <h2 id="destination-onward-title">{t.onward}</h2>
        <ul className={styles.guideLinks}>{onward.map((id) => (
          <li key={id}><Link href={localePath(locale, `/destinations/${id}`)}>{destinationCopy[id][locale].name}</Link></li>
        ))}</ul>
      </section>}
    </div>
  );
}
