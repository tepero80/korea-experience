import Link from 'next/link';
import { compileMDX } from 'next-mdx-remote/rsc';
import type { ComponentProps } from 'react';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import { destinationCopy, isLocalizedDestinationId } from '@/data/localization/destinations';
import { uiCopy } from '@/data/localization/ui';
import { placesFor } from '@/lib/editorial';
import { LANGUAGES, localePath, type LocalizedLocale } from '@/lib/i18n';
import { getLocalizedLink, type LocalizedGuide as Guide } from '@/lib/localized-content';
import { guideHeroPhotograph, mediaFor } from '@/lib/media';
import { localizedMarkdownOnly } from './guide-mdx';
import { LocalizedImage, LocalizedPhotoCredit } from './LocalizedPhoto';
import styles from './Localized.module.css';

function markdownAnchor({ href, children, ...props }: ComponentProps<'a'>, locale: LocalizedLocale) {
  const t = uiCopy[locale];
  if (!href || !/^(?:#|\/(?!\/)|https?:\/\/|mailto:|tel:)/i.test(href)) return <span>{children}</span>;
  const link = getLocalizedLink(locale, href);
  return (
    <a {...props} href={link.href} hrefLang={link.englishFallback ? 'en' : undefined}>
      {children}{link.englishFallback && <> <small className={styles.fallback}>({t.english})</small></>}
    </a>
  );
}

export default async function LocalizedGuide({ guide }: { guide: Guide }) {
  const { locale, post, slug } = guide;
  const t = uiCopy[locale];
  const editorial = post.editorial;
  const places = placesFor(editorial?.placeIds || []);
  const regions = editorial?.regions.filter(isLocalizedDestinationId) ?? [];
  const hero = guideHeroPhotograph(editorial?.heroMediaId, post.image);
  const home = localePath(locale, '/');
  const { content } = await compileMDX({
    source: guide.body,
    options: {
      blockJS: true,
      blockDangerousJS: true,
      mdxOptions: { remarkPlugins: [remarkGfm, localizedMarkdownOnly], rehypePlugins: [rehypeSlug] },
    },
    components: {
      a: (props) => markdownAnchor(props, locale),
      table: (props) => <div className={styles.table}><table {...props} /></div>,
      GuidePhoto: ({ id, caption }: { id: string; caption: string }) => {
        const photo = mediaFor(id);
        if (!photo) throw Error(`Unknown localized guide photo ${id}`);
        return (
          <figure className={styles.guideFigure}>
            <LocalizedImage photo={photo} sizes="(max-width: 760px) 100vw, 680px" />
            <figcaption><span>{caption}</span><LocalizedPhotoCredit photo={photo} locale={locale} /></figcaption>
          </figure>
        );
      },
    },
  });

  return (
    <article className={`wrap article-shell editorial-travel-surface ${styles.guideWrap}`}>
      <nav className="breadcrumbs" aria-label={t.guides}>
        <Link href={home}>{t.home}</Link><span aria-hidden="true">/</span><Link href={`${home}#guides`}>{t.guides}</Link>
      </nav>
      <header className={`article-header ${styles.localizedTitle}`}>
        <h1>{guide.title}</h1>
        <p className="article-deck">{guide.excerpt}</p>
        <div className="article-byline">
          {post.checkedAt && (
            <span>{t.informationChecked}{' '}
              <time dateTime={post.checkedAt}>{new Intl.DateTimeFormat(LANGUAGES[locale].tag, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(post.checkedAt))}</time>
            </span>
          )}
          <Link href={`/blog/${slug}`} hrefLang="en">{t.readEnglish}</Link>
        </div>
      </header>
      {hero && (
        <figure className={styles.guideFigure}>
          <LocalizedImage photo={hero} prominent sizes="(max-width: 760px) 100vw, 900px" />
          <figcaption><LocalizedPhotoCredit photo={hero} locale={locale} /></figcaption>
        </figure>
      )}
      <div className="article-body">{content}</div>
      {places.length > 0 && (
        <section className={`article-body ${styles.section}`} aria-labelledby="guide-places-title">
          <h2 id="guide-places-title">{t.places}</h2>
          <ul className={styles.guideLinks}>{places.map((place) => (
            <li key={place.id}>
              <span lang="ko">{place.nameKo}{place.address && <> · {place.address}</>}</span>{' · '}
              <a href={`https://map.naver.com/p/search/${encodeURIComponent(place.naverMapQuery || place.nameKo)}`}>{t.map}</a>
            </li>
          ))}</ul>
        </section>
      )}
      {regions.length > 0 && (
        <section className={`article-body ${styles.section}`} aria-labelledby="guide-region-title">
          <h2 id="guide-region-title">{t.destinations}</h2>
          <ul className={styles.guideLinks}>{regions.map((region) => (
            <li key={region}><Link href={localePath(locale, `/destinations/${region}`)}>{destinationCopy[region][locale].name}</Link></li>
          ))}</ul>
        </section>
      )}
    </article>
  );
}
