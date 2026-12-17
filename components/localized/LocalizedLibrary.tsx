import Icon from '@/components/site/Icon';
import { homeCategories } from '@/data/localization/home';
import { libraryCopy } from '@/data/localization/library';
import { homeTools, uiCopy } from '@/data/localization/ui';
import { getGuideDirectory } from '@/lib/guide-directory';
import { isLocalizationPreview } from '@/lib/localized-content';
import AdSlot from '@/components/site/AdSlot';
import { localePath, type LocalizedLocale } from '@/lib/i18n';
import { TRAVEL_CATEGORIES, type CategoryId } from '@/lib/taxonomy';
import { LocalizedImage, LocalizedPhotoCredit } from './LocalizedPhoto';
import styles from './Library.module.css';

type LibraryProps = { locale: LocalizedLocale; category?: CategoryId };
type Guides = ReturnType<typeof getGuideDirectory>['english'];

function DirectorySection({
  locale,
  category,
  id,
  guides,
}: LibraryProps & { id: 'native' | 'english' | 'archive'; guides: Guides }) {
  if (!guides.length) return null;
  const t = libraryCopy(locale);
  const groups = category
    ? [{ slug: category, items: guides }]
    : TRAVEL_CATEGORIES.map(({ slug }) => ({
        slug,
        items: guides.filter((guide) => guide.categoryId === slug),
      })).filter(({ items }) => items.length);
  return (
    <section id={id} aria-label={t(id)} className={styles.directory}>
      {!category && <h2>{t(id)}</h2>}
      {id === 'archive' && <p>{t('archiveNote')}</p>}
      {groups.map(({ slug, items }) => (
        <details key={slug} className="guide-directory" open={Boolean(category && id === 'native')}>
          <summary>
            {category ? t(id) : homeCategories[slug].title[locale]} ({items.length})
            {!category && id !== 'native' && <small> · {uiCopy[locale].english}</small>}
          </summary>
          <ul>
            {items.map(({ id, title, href, englishFallback }) => (
              <li key={id}>
                <a
                  href={href}
                  hrefLang={englishFallback ? 'en' : undefined}
                  lang={englishFallback ? 'en' : undefined}
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}

export default function LocalizedLibrary({ locale, category }: LibraryProps) {
  const t = libraryCopy(locale);
  const ui = uiCopy[locale];
  const { total, featured, translated, english, archive } = getGuideDirectory(locale, category);
  const topic = category && homeCategories[category];
  return (
    <div className={`wrap library-page ${styles.library}`}>
      <header className="page-intro">
        <h1 className="section-title">{topic ? topic.title[locale] : t('title')}</h1>
        <p>{t(category ?? 'intro')}</p>
      </header>
      <nav className="filter-links" aria-label={t('topics')}>
        <a href={localePath(locale, '/blog')} aria-current={!category ? 'page' : undefined}>
          {ui.listAll}
        </a>
        {TRAVEL_CATEGORIES.map(({ slug }) => (
          <a
            key={slug}
            href={localePath(locale, `/blog/category/${slug}`)}
            aria-current={category === slug ? 'page' : undefined}
          >
            {homeCategories[slug].title[locale]}
          </a>
        ))}
      </nav>
      <div className="list-meta">
        <span>{ui.searchResults.replace('{count}', String(total))}</span>
        {english.length > 0 && <a href="#english">{ui.browseEnglish}</a>}
      </div>
      {featured.length > 0 && (
        <section aria-labelledby="featured-guides-title">
          <h2 id="featured-guides-title">{topic ? topic.question[locale] : ui.featured}</h2>
          <div className="guide-grid">
            {featured.map(({ id, href, englishFallback, categoryId, title, excerpt, photo }) => (
              <a
                key={id}
                href={href}
                hrefLang={englishFallback ? 'en' : undefined}
                className="guide-card"
              >
                <div className="guide-card-image">
                  <LocalizedImage
                    photo={photo}
                    sizes="(max-width: 700px) 100vw, (max-width: 1000px) 45vw, 400px"
                  />
                </div>
                <div className="guide-card-copy">
                  <span className="eyebrow">
                    {homeCategories[categoryId].title[locale]}
                    {englishFallback && ` (${ui.english})`}
                  </span>
                  <h3 lang={englishFallback ? 'en' : undefined}>{title}</h3>
                  <p lang={englishFallback ? 'en' : undefined}>{excerpt}</p>
                </div>
              </a>
            ))}
          </div>
          <details className="home-photo-credits">
            <summary>{ui.photoCredit}</summary>
            <ul>
              {featured.map(({ id, title, englishFallback, photo }) => (
                <li key={id}>
                  <span lang={englishFallback ? 'en' : undefined}>{title}</span> ·{' '}
                  <LocalizedPhotoCredit locale={locale} photo={photo} />
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}
      {category === 'plan-your-trip' && (
        <nav className={styles.planning} aria-label={ui.tools}>
          {homeTools
            .filter(({ slug }) => slug !== 'transit-pass')
            .map(({ slug, title }) => (
              <a key={slug} href={localePath(locale, `/tools/${slug}`)}>
                {title[locale]} <Icon name="arrow" />
              </a>
            ))}
          <a href={localePath(locale, '/tools/packing-checklist')}>
            {t('checklist')} <Icon name="arrow" />
          </a>
        </nav>
      )}
      <DirectorySection locale={locale} category={category} id="native" guides={translated} />
      <DirectorySection locale={locale} category={category} id="english" guides={english} />
      <DirectorySection locale={locale} category={category} id="archive" guides={archive} />
      {featured.length > 0 && !isLocalizationPreview() && <AdSlot key={category ?? 'library'} />}
    </div>
  );
}
