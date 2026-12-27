import type { ReactNode } from 'react';
import DiscoveryLink from '@/components/site/DiscoveryLink';
import PlayKorea from '@/components/site/PlayKorea';
import Icon from '@/components/site/Icon';
import { LOCALIZED_DESTINATION_IDS } from '@/data/localization/destinations';
import { homeCategories, homeJourney, homeSections, homeToolDetails, homeWinterFeatures, homeWinterMonths } from '@/data/localization/home';
import { homeGuides, homeTools, uiCopy } from '@/data/localization/ui';
import type { DiscoveryEvent } from '@/lib/analytics-policy';
import { getDestinations } from '@/lib/destinations';
import { HOME_FEATURE } from '@/lib/home-feature';
import { localePath, type LocalizedLocale } from '@/lib/i18n';
import { getLocalizedGuides, getLocalizedLink } from '@/lib/localized-content';
import { mediaFor } from '@/lib/media';
import { getPostBySlug } from '@/lib/posts';
import { TRAVEL_CATEGORIES } from '@/lib/taxonomy';
import { DestinationCards } from './LocalizedDestinations';
import { LocalizedImage, LocalizedPhotoCredit } from './LocalizedPhoto';
import { LocalizedAtlas } from './LocalizedPostcards';
import LocalizedSearch from './LocalizedSearch';
import styles from './Localized.module.css';

function HomeLink({ locale, to, className, event, children }: {
  locale: LocalizedLocale; to: string; className?: string; event?: DiscoveryEvent; children: ReactNode;
}) {
  const { href, englishFallback } = getLocalizedLink(locale, to);
  const label = (
    <>{children}{englishFallback && <> <small className={styles.fallback}>({uiCopy[locale].english})</small></>}</>
  );
  return event ? (
    <DiscoveryLink className={className} event={event} href={to}>{label}</DiscoveryLink>
  ) : (
    <a className={className} href={href} hrefLang={englishFallback ? 'en' : undefined}>
      {label}
    </a>
  );
}

const mainGuides = homeGuides.filter(({ photoId, slug }) =>
  photoId && !homeWinterFeatures.some((feature) => feature.slug === slug),
);
const winterGuides = homeWinterFeatures.flatMap((feature) => {
  const guide = homeGuides.find(({ slug }) => slug === feature.slug);
  return guide ? [{ ...guide, ...feature, photo: mediaFor(guide.photoId) }] : [];
});

function GuideCards({ locale }: { locale: LocalizedLocale }) {
  const cards = mainGuides.flatMap(({ slug, title, summary, photoId }) => {
    const post = getPostBySlug(slug);
    const photo = mediaFor(photoId);
    return post?.indexable && post.reviewed && photo?.credit.kind === 'photograph'
      ? [{ slug, title, summary, photo, category: homeCategories[post.categoryId].title[locale] }]
      : [];
  });
  return (
    <>
      <div className={`guide-grid ${styles.cards}`}>
        {cards.map(({ slug, photo, title, summary, category }, index) => (
          <HomeLink key={slug} className="guide-card" locale={locale} to={`/blog/${slug}`}>
            <div className={`guide-card-image ${styles.cardImage}`}>
              <LocalizedImage photo={photo} sizes={index === 0
                ? '(max-width: 700px) calc(100vw - 40px), (max-width: 900px) calc(100vw - 80px), (max-width: 1360px) calc((100vw - 124px) / 3), 420px'
                : '(max-width: 700px) calc((100vw - 52px) / 2), (max-width: 900px) calc((100vw - 100px) / 2), (max-width: 1360px) calc((100vw - 124px) / 3), 420px'} />
            </div>
            <div className="guide-card-copy">
              <span className="eyebrow">{category}</span>
              <h3>{title[locale]}</h3>
              <p>{summary[locale]}</p>
            </div>
          </HomeLink>
        ))}
      </div>
      <details className="home-photo-credits">
        <summary>{uiCopy[locale].photoCredit}</summary>
        <ul>{cards.map(({ slug, photo, title }) => (
          <li key={slug}>{title[locale]} · <LocalizedPhotoCredit photo={photo} locale={locale} /></li>
        ))}</ul>
      </details>
    </>
  );
}

export default function LocalizedHome({ locale }: { locale: LocalizedLocale }) {
  const t = uiCopy[locale];
  const destinations = getDestinations();
  const homeCities = LOCALIZED_DESTINATION_IDS.flatMap((id) => destinations.filter((city) => city.id === id));
  const hasGangwon = destinations.some(({ area, indexable }) => area === 'Gangwon' && indexable);
  const featuredPhoto = mediaFor(HOME_FEATURE.photoId);
  const index = getLocalizedGuides(locale).map(({ slug, title, excerpt }) => ({
    slug, title, excerpt, href: localePath(locale, `/blog/${slug}`),
  }));
  const airport = homeGuides.find(({ slug }) => slug === 'airport-limousine-bus-vs-arex-express-train');
  const itinerary = homeTools.find(({ slug }) => slug === 'itinerary');
  const packing = homeGuides.find(({ slug }) => slug === 'korea-winter-packing-checklist');

  return (
    <div className={`home-magazine editorial-travel-surface ${styles.home}`}>
      <LocalizedAtlas locale={locale} translations={new Map(index.map((guide) => [guide.slug, guide]))}>
        <nav aria-label={t.travelTips}>
          <HomeLink locale={locale} event="home_first_trip" to="/blog/first-trip-to-korea-planning-guide">{t.firstTrip}</HomeLink>
          <DiscoveryLink event="home_destinations" href="#home-destinations">{t.explore}</DiscoveryLink>
        </nav>
      </LocalizedAtlas>
      <section className="magazine-opening wrap" aria-labelledby="search-heading">
        <header className="magazine-heading">
          <h2 className="section-title" id="search-heading">{t.travelTips}</h2>
          <p>{t.intro}</p>
          <div className="home-hero-actions">
            <a className="text-link" href="#guides"><Icon name="search" /> {t.searchLabel}</a>
          </div>
        </header>
        <div className="magazine-feature">
          {featuredPhoto && (
            <figure>
              <LocalizedImage photo={featuredPhoto} alt={t.featurePlace} sizes="(max-width: 760px) 100vw, 55vw" />
              <figcaption>
                <span>{t.featurePlace}</span><LocalizedPhotoCredit photo={featuredPhoto} locale={locale} />
              </figcaption>
            </figure>
          )}
          <HomeLink locale={locale} className="magazine-feature-link" event="home_destination" to={`/destinations/${HOME_FEATURE.region}`}>
            <span><strong>{t.featureTitle}</strong><span>{t.featureSummary}</span></span><Icon name="arrow" />
          </HomeLink>
        </div>
      </section>

      <section className="wrap home-destinations" id="home-destinations" tabIndex={-1} aria-labelledby="destinations-title">
        <header className="home-destination-heading">
          <h2 className="section-title" id="destinations-title">{t.destinations}</h2>
          <HomeLink className="text-link" locale={locale} event="home_all_destinations" to="/destinations">
            {homeSections.allDestinations[locale].replace('{count}', String(destinations.length))} <Icon name="next" />
          </HomeLink>
        </header>
        <DestinationCards locale={locale} regions={homeCities} home />
      </section>

      <nav className="wrap home-quick-links" aria-label={homeSections.quickLinks[locale]}>
        {airport && <HomeLink locale={locale} to={`/blog/${airport.slug}`}>{airport.title[locale]}</HomeLink>}
        {itinerary && <HomeLink locale={locale} to={`/tools/${itinerary.slug}`}>{itinerary.title[locale]}</HomeLink>}
        <HomeLink locale={locale} to="/blog/korea-travel-problem-solving-guide">{homeSections.help[locale]}</HomeLink>
        <a href="#winter-trip-planning">{t.seasonal}</a>
        {hasGangwon && <HomeLink locale={locale} to="/destinations#gangwon">{homeSections.gangwon[locale]}</HomeLink>}
      </nav>

      <section className="journey-band" aria-label={t.travelTips}>
        <div className={`wrap journey-band-inner ${styles.journey}`}>
          {homeJourney.map(({ category, title, summary }) => (
            <HomeLink key={category} locale={locale} to={`/blog/category/${category}`}>
              <div><h2>{title[locale]}</h2><p>{summary[locale]}</p></div>
              <Icon name="arrow" />
            </HomeLink>
          ))}
        </div>
      </section>

      <section className="wrap section-space home-reads" aria-labelledby="featured-guides-title">
        <header className="section-heading">
          <h2 className="section-title" id="featured-guides-title">{t.featured}</h2>
          <HomeLink className="text-link" locale={locale} to="/blog">{homeSections.browseGuides[locale]} <Icon name="next" /></HomeLink>
        </header>
        <GuideCards locale={locale} />
      </section>

      <section className={`wrap ${styles.section}`} id="guides" tabIndex={-1} aria-labelledby="guide-index-title">
        <header><h2 className="section-title" id="guide-index-title">{t.guides}</h2></header>
        <LocalizedSearch items={index} copy={t} />
      </section>

      <section className="season-section" aria-labelledby="winter-trip-planning">
        <div className="wrap">
          <header className="section-heading">
            <h2 className="section-title" id="winter-trip-planning" tabIndex={-1}>{t.seasonal}</h2>
            <p className="section-intro">{t.seasonalIntro}</p>
          </header>
          <div className="season-grid">
            {winterGuides.map(({ slug, photo, title, summary, location, action }) => (
              <HomeLink key={slug} locale={locale} to={`/blog/${slug}`}>
                {photo && <LocalizedImage photo={photo} sizes="(max-width: 760px) calc(100vw - 40px), (max-width: 1360px) calc((100vw - 105px) / 2), 628px" />}
                <div className="season-card-copy">
                  {photo && <span className="season-card-location">{location[locale]}</span>}
                  <h3>{title[locale]}</h3><p>{summary[locale]}</p>
                  <span className="text-link">{action[locale]} <Icon name="arrow" /></span>
                </div>
              </HomeLink>
            ))}
          </div>
          <div className="season-more">
            {packing && <HomeLink className="text-link" locale={locale} to={`/blog/${packing.slug}`}>
              {packing.title[locale]} <Icon name="arrow" />
            </HomeLink>}
            <HomeLink className="text-link" locale={locale} to="/blog/best-time-to-visit-korea-month-by-month-weather">
              {homeWinterMonths[locale]} <Icon name="arrow" />
            </HomeLink>
          </div>
          <details className="home-photo-credits">
            <summary>{t.photoCredit}</summary>
            <ul>{winterGuides.map(({ slug, photo, location }) => photo && (
              <li key={slug}>{location[locale]} · <LocalizedPhotoCredit photo={photo} locale={locale} /></li>
            ))}</ul>
          </details>
        </div>
      </section>

      <div className="wrap"><PlayKorea /></div>
      <section className="tools-band" id="tools" aria-labelledby="tools-title">
        <div className="wrap tools-feature">
          <div>
            <h2 className="section-title" id="tools-title">{t.tools}</h2>
            <p>{homeSections.toolIntro[locale]}</p>
            <HomeLink className="button button-dark" locale={locale} to="/tools">{homeSections.allTools[locale]} <Icon name="arrow" /></HomeLink>
          </div>
          <div className="tool-feature-list">
            {homeTools.map(({ slug, title }) => (
              <HomeLink key={slug} locale={locale} to={`/tools/${slug}`}>
                <div><h3>{title[locale]}</h3><p>{homeToolDetails[slug][locale]}</p></div>
                <Icon name="arrow" />
              </HomeLink>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap section-space" aria-labelledby="home-categories-title">
        <header className="section-heading">
          <h2 className="section-title" id="home-categories-title">{homeSections.questions[locale]}</h2>
          <HomeLink className="text-link" locale={locale} to="/destinations">{t.explore} <Icon name="next" /></HomeLink>
        </header>
        <div className="category-grid">
          {TRAVEL_CATEGORIES.map(({ slug }) => (
            <HomeLink key={slug} locale={locale} to={`/blog/category/${slug}`}>
              <h3>{homeCategories[slug].title[locale]}</h3>
              <p>{homeCategories[slug].question[locale]}</p>
              <Icon name="arrow" />
            </HomeLink>
          ))}
        </div>
      </section>

      <section className="wrap trust-strip" aria-labelledby="home-trust-title">
        <div><h2 id="home-trust-title">{homeSections.trustTitle[locale]}</h2></div>
        <div>
          <p>{homeSections.trustText[locale]}</p>
          <HomeLink className="text-link" locale={locale} to="/editorial-policy">{t.editorial} <Icon name="next" /></HomeLink>
        </div>
      </section>
    </div>
  );
}
