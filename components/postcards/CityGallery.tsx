'use client';

import { useRef, useState, type ReactNode } from 'react';
import type { CitySlide } from '@/lib/city-scenes';
import { localePath, type Locale } from '@/lib/i18n';
import Icon from '@/components/site/Icon';
import styles from './city.module.css';

const defaults = {
  back: 'Back to map',
  destinations: 'All destinations',
  previous: 'Previous photo',
  next: 'Next photo',
  show: 'Show',
  photos: 'photographs',
  credit: 'Photo credit',
  english: 'English',
};

export default function CityGallery({
  city,
  title,
  secondaryTitle,
  backToMap,
  slides,
  labels = defaults,
  children,
  locale = 'en',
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
  const backHref = backToMap
    ? localePath(locale, '/') + '#map-' + city
    : localePath(locale, '/destinations');
  const [index, setIndex] = useState(0);
  const active = slides[index];
  const { photo } = active;
  const firstTouch = useRef<{ x: number; y: number } | null>(null);
  const thumbnails = useRef<(HTMLButtonElement | null)[]>([]);

  function move(offset: number, fromThumbnail?: number) {
    const next = ((fromThumbnail ?? index) + offset + slides.length) % slides.length;
    setIndex(next);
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
          sizes="(max-width: 760px) max(100vw, 118svh), 100vw"
          fetchPriority="high"
          alt={photo.alt}
          style={{ objectPosition: photo.focal }}
        />
      </div>
      <div className={styles.top}>
        <a href={backHref} className={styles.back}>
          <Icon name="next" />
          {backToMap ? labels.back : labels.destinations}
        </a>
        <div className={styles.options}>
          <a
            href={'/image-credits#' + photo.id}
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
            href={active.href}
            hrefLang={active.englishFallback ? 'en' : undefined}
            aria-describedby={'scene-note-' + city}
          >
            <h2>{active.title}</h2>
            <Icon name="arrow" width="28" height="28" />
          </a>
          <p id={'scene-note-' + city}>
            {active.note}
            {active.englishFallback && <small> ({labels.english})</small>}
          </p>
        </div>
        {slides.length > 1 && (
          <div
            className={styles.controls}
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
                  aria-pressed={i === index}
                  aria-label={labels.show + ' ' + name}
                  ref={(button) => {
                    thumbnails.current[i] = button;
                  }}
                  onClick={() => setIndex(i)}
                >
                  <img
                    src={image.src}
                    srcSet={image.srcSet}
                    sizes="110px"
                    width={image.width}
                    height={image.height}
                    alt=""
                    style={{ objectPosition: image.focal }}
                  />
                </button>
              ))}
            </div>
            <div className={styles.arrows}>
              <button type="button" aria-label={labels.previous} onClick={() => move(-1)}>
                <Icon name="next" width="23" height="23" />
              </button>
              <button type="button" aria-label={labels.next} onClick={() => move(1)}>
                <Icon name="next" width="23" height="23" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
