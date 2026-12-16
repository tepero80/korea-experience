'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CitySlide } from '@/lib/city-scenes';
import { localePath, type Locale } from '@/lib/i18n';
import { useEdition } from '@/components/localized/Edition';
import { galleryLabels } from '@/data/localization/postcards';
import { LANGUAGES } from '@/lib/i18n';
import Icon from '@/components/site/Icon';
import styles from './city.module.css';

const heroSizes = '(max-width: 760px) max(100vw, 118svh), 100vw';

function photoDate(date: string, locale: Locale) {
  if (date.length === 4) return date;
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    calendar: 'gregory',
    timeZone: 'Asia/Seoul',
  }).format(new Date(date.slice(0, 7) + '-01T00:00:00+09:00'));
}

const defaults = {
  back: 'Back to map',
  destinations: 'All destinations',
  previous: 'Previous photo',
  next: 'Next photo',
  show: 'Show',
  photos: 'photographs',
  taken: 'Photo',
  credit: 'Photo credit',
  english: 'English',
};

export default function CityGallery({
  city,
  title,
  secondaryTitle,
  backToMap,
  slides,
  labels: suppliedLabels,
  children,
  locale: sourceLocale,
}: {
  city: string;
  title: string;
  secondaryTitle?: string;
  backToMap: boolean;
  slides: CitySlide[];
  labels?: typeof defaults;
  children?: ReactNode;
  locale?: Locale;
}) {
  const edition = useEdition();
  const locale = sourceLocale ?? edition.locale;
  const labels = suppliedLabels ?? (locale === 'en' ? defaults : galleryLabels(locale));
  const backHref = backToMap
    ? localePath(locale, '/') + '#map-' + city
    : localePath(locale, '/destinations');
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [index, setIndex] = useState(0);
  const [viewed, setViewed] = useState([0]);
  const active = slides[index];
  const { photo } = active;
  const target = edition.link(active.href);
  const english = active.englishFallback || target.englishFallback;
  const firstTouch = useRef<{ x: number; y: number } | null>(null);
  const thumbnails = useRef<(HTMLButtonElement | null)[]>([]);

  function select(next: number) {
    setIndex(next);
    // Keep the hero candidate after moving on, so the strip never fetches a smaller copy.
    if (!viewed.includes(next)) setViewed([...viewed, next]);
  }

  function move(offset: number, fromThumbnail?: number) {
    const next = ((fromThumbnail ?? index) + offset + slides.length) % slides.length;
    select(next);
    if (fromThumbnail !== undefined) thumbnails.current[next]?.focus({ preventScroll: true });
  }

  return (
    <section
      data-city-gallery={city}
      data-sunset={photo.id === 'busan-dadaepo-beach-sunset'}
      data-localized={locale !== 'en'}
      className={styles.scene}
      aria-label={title + ' ' + labels.photos}
      onTouchStart={(event) => {
        const t = event.touches[0];
        firstTouch.current = event.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchCancel={() => {
        firstTouch.current = null;
      }}
      onTouchEnd={(event) => {
        const start = firstTouch.current;
        firstTouch.current = null;
        if (!start || event.touches.length) return;
        const dx = event.changedTouches[0].clientX - start.x;
        const dy = event.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) >= 46 && Math.abs(dx) > Math.abs(dy) * 1.4) move(dx < 0 ? 1 : -1);
      }}
    >
      <div className={styles.visual}>
        <img
          key={photo.id}
          src={photo.src}
          srcSet={photo.srcSet}
          width={photo.width}
          height={photo.height}
          sizes={heroSizes}
          fetchPriority="high"
          alt={photo.alt}
          onError={(event) => {
            event.currentTarget.style.opacity = '0';
          }}
          onLoad={(event) => {
            event.currentTarget.style.opacity = '';
          }}
          style={{ objectPosition: photo.focal }}
        />
      </div>
      <div className={styles.top} lang={LANGUAGES[locale].tag}>
        <a href={backHref} className={styles.back}>
          <Icon name="next" />
          {backToMap ? labels.back : labels.destinations}
        </a>
        <div className={styles.options}>
          <a
            href={edition.link('/image-credits#' + photo.id).href}
            hrefLang="en"
            className={styles.credit}
            aria-label={labels.credit + ' · ' + photo.byline}
          >
            <span aria-hidden="true">©</span> {labels.credit}
          </a>
          {children}
        </div>
      </div>
      <div
        className={styles.heading}
        data-size={title.length >= 8 ? 'long' : title.length >= 6 ? 'medium' : 'short'}
      >
        <h1>{title}</h1>
        {secondaryTitle && <span lang="ko">{secondaryTitle}</span>}
      </div>
      <div className={styles.base}>
        <div aria-live="polite" aria-atomic="true" className={styles.caption}>
          <a
            href={target.href}
            hrefLang={english ? 'en' : undefined}
            aria-describedby={'scene-note-' + city}
          >
            <h2>{active.title}</h2>
            <Icon name="arrow" width="28" height="28" />
          </a>
          <p id={'scene-note-' + city}>
            {active.note}
            {english && <small lang={LANGUAGES[locale].tag}> ({labels.english})</small>}
          </p>
          {(photo.capturedAt || photo.caption) && (
            <small className={styles.context}>
              {photo.capturedAt && (
                <>
                  {labels.taken}{' '}
                  <time dateTime={photo.capturedAt}>{photoDate(photo.capturedAt, locale)}</time>
                </>
              )}
              {photo.capturedAt && photo.caption && ' · '}
              {photo.caption && <span lang={active.captionLang}>{photo.caption}</span>}
            </small>
          )}
        </div>
        {slides.length > 1 && (
          <div
            className={styles.controls} lang={LANGUAGES[locale].tag}
            onKeyDown={(event) => {
              if (
                !['ArrowLeft', 'ArrowRight'].includes(event.key) ||
                event.altKey ||
                event.metaKey ||
                event.ctrlKey
              )
                return;
              event.preventDefault();
              const focused = thumbnails.current.findIndex((button) => button === event.target);
              move(event.key === 'ArrowLeft' ? -1 : 1, focused < 0 ? undefined : focused);
            }}
          >
            <div className={styles.strip}>
              {slides.map(({ photo: image, title: name }, i) => (
                <button
                  key={image.id}
                  type="button"
                  disabled={!ready}
                  aria-pressed={i === index}
                  aria-label={labels.show + ' ' + name}
                  ref={(button) => {
                    thumbnails.current[i] = button;
                  }}
                  onClick={() => select(i)}
                >
                  <img
                    src={image.src}
                    srcSet={image.srcSet}
                    sizes={viewed.includes(i) ? heroSizes : '110px'}
                    loading="lazy"
                    fetchPriority="low"
                    decoding="async"
                    width={image.width}
                    height={image.height}
                    alt=""
                    style={{ objectPosition: image.focal }}
                  />
                </button>
              ))}
            </div>
            <div className={styles.arrows}>
              <button
                type="button"
                disabled={!ready}
                aria-label={labels.previous}
                onClick={() => move(-1)}
              >
                <Icon name="next" width="23" height="23" />
              </button>
              <button
                type="button"
                disabled={!ready}
                aria-label={labels.next}
                onClick={() => move(1)}
              >
                <Icon name="next" width="23" height="23" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
