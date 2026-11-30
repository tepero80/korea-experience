import Link from 'next/link';
import Icon from '@/components/site/Icon';
import { homeGuides, homeTools, uiCopy } from '@/data/localization/ui';
import { HOME_FEATURE } from '@/lib/home-feature';
import { localePath, type LocalizedLocale } from '@/lib/i18n';
import { getLocalizedGuides, getLocalizedLink } from '@/lib/localized-content';
import { mediaFor } from '@/lib/media';
import { DestinationCards } from './LocalizedDestinations';
import { LocalizedImage, LocalizedPhotoCredit } from './LocalizedPhoto';
import LocalizedSearch from './LocalizedSearch';
import styles from './Localized.module.css';

function GuideCards({ locale, guides }: { locale: LocalizedLocale; guides: typeof homeGuides }) {
  const t = uiCopy[locale];
  const cards = guides.map((guide) => ({ ...guide, photo: mediaFor(guide.photoId) }));
  return (
    <>
      <div className={`guide-grid ${styles.cards}`}>
      {cards.map(({ slug, photo, title, summary }) => {
        const { href, englishFallback } = getLocalizedLink(locale, `/blog/${slug}`);
        return (
          <Link key={slug} className="guide-card" href={href} hrefLang={englishFallback ? 'en' : undefined}>
            {photo && (
              <div className={`guide-card-image ${styles.cardImage}`}>
                <LocalizedImage photo={photo} sizes="(max-width: 600px) 50vw, (max-width: 920px) 34vw, 320px" />
              </div>
            )}
            <div className="guide-card-copy">
              <h3>{title[locale]}</h3>
              <p>{summary[locale]}</p>
              {englishFallback && <small className={styles.fallback}>{t.english}</small>}
            </div>
          </Link>
        );
      })}
      </div>
      <details className="home-photo-credits">
        <summary>{t.photoCredit}</summary>
        <ul>{cards.map(({ slug, photo, title }) => photo && (
          <li key={slug}>{title[locale]} · <LocalizedPhotoCredit photo={photo} locale={locale} /></li>
        ))}</ul>
      </details>
    </>
  );
}

export default function LocalizedHome({ locale }: { locale: LocalizedLocale }) {
  const t = uiCopy[locale];
  const featuredPhoto = mediaFor(HOME_FEATURE.photoId);
  const firstTrip = getLocalizedLink(locale, `/blog/${homeGuides[0].slug}`);
  const index = getLocalizedGuides(locale).map(({ slug, title, excerpt }) => ({
    slug, title, excerpt, href: localePath(locale, `/blog/${slug}`),
  }));

  return (
    <div className="home-magazine editorial-travel-surface">
      <section className="magazine-opening wrap" aria-labelledby="home-title">
        <header className={`magazine-heading ${styles.homeTitle}`}>
          <h1 id="home-title">{t.headline}</h1>
          <p>{t.intro}</p>
          <nav className="home-entry-links" aria-label={t.travelTips}>
            <Link href={firstTrip.href} hrefLang={firstTrip.englishFallback ? 'en' : undefined}>
              {t.firstTrip}{firstTrip.englishFallback && <>&nbsp;({t.english})</>}
            </Link>
            <a href="#home-destinations">{t.explore}</a>
          </nav>
        </header>
        <div className="magazine-feature">
          {featuredPhoto && (
            <figure>
              <LocalizedImage photo={featuredPhoto} alt={t.featurePlace} prominent sizes="(max-width: 760px) 100vw, 55vw" />
              <figcaption>
                <span>{t.featurePlace}</span><LocalizedPhotoCredit photo={featuredPhoto} locale={locale} />
              </figcaption>
            </figure>
          )}
          <Link className="magazine-feature-link" href={localePath(locale, `/destinations/${HOME_FEATURE.region}`)}>
            <span><strong>{t.featureTitle}</strong><span>{t.featureSummary}</span></span><Icon name="arrow" />
          </Link>
        </div>
      </section>

      <section className={`wrap ${styles.section}`} id="home-destinations" aria-labelledby="destinations-title">
        <header className="home-destination-heading">
          <h2 className="section-title" id="destinations-title">{t.destinations}</h2>
          <Link className="text-link" href={localePath(locale, '/destinations')}>{t.explore} <Icon name="next" /></Link>
        </header>
        <DestinationCards locale={locale} />
      </section>

      <section className={`wrap ${styles.section}`} id="guides" aria-labelledby="guide-index-title">
        <header><h2 className="section-title" id="guide-index-title">{t.guides}</h2></header>
        <LocalizedSearch items={index} copy={t} />
      </section>

      <section className={`wrap ${styles.section}`} aria-labelledby="featured-guides-title">
        <header><h2 className="section-title" id="featured-guides-title">{t.featured}</h2></header>
        <GuideCards locale={locale} guides={homeGuides.slice(0, 10)} />
      </section>

      <section className={`wrap ${styles.section}`} aria-labelledby="seasonal-guides-title">
        <header><h2 className="section-title" id="seasonal-guides-title">{t.seasonal}</h2><p>{t.seasonalIntro}</p></header>
        <GuideCards locale={locale} guides={homeGuides.slice(10)} />
      </section>

      <section className={`wrap ${styles.section}`} id="tools" aria-labelledby="tools-title">
        <header><h2 className="section-title" id="tools-title">{t.tools}</h2><p>{t.toolsIntro}</p></header>
        <div className={`guide-grid ${styles.cards}`}>
          {homeTools.map(({ slug, title, summary }) => {
            const { href, englishFallback } = getLocalizedLink(locale, `/tools/${slug}`);
            return (
              <Link key={slug} className="guide-card" href={href} hrefLang={englishFallback ? 'en' : undefined}>
                <div className="guide-card-copy">
                  <h3>{title[locale]}</h3>
                  <p>{summary[locale]}</p>
                  {englishFallback && <small className={styles.fallback}>{t.english}</small>}
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
