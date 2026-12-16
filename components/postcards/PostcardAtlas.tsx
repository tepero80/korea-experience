'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Postcard } from '@/lib/postcards';
import Icon from '@/components/site/Icon';
import DiscoveryLink from '@/components/site/DiscoveryLink';
import styles from './postcards.module.css';

const english = {
  title: 'Where to in Korea?',
  choose: 'Choose a destination',
  previous: 'Previous destination',
  next: 'Next destination',
  all: 'All guides',
  credits: 'Photo credits',
  english: 'English',
};

export default function PostcardAtlas({
  cities,
  labels = english,
  children,
}: {
  cities: Postcard[];
  labels?: typeof english;
  children: ReactNode;
}) {
  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(0);
  const pins = useRef<(HTMLAnchorElement | null)[]>([]);
  const city = cities[index];

  useEffect(() => {
    const restore = () => {
      const selected = cities.findIndex(({ id }) => location.hash === '#map-' + id);
      if (selected !== -1) setIndex(selected);
      else if (!location.hash) setIndex(0);
    };
    restore();
    setReady(true);
    window.addEventListener('hashchange', restore);
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('hashchange', restore);
      window.removeEventListener('pageshow', restore);
    };
  }, [cities]);

  function select(i: number, focus = false) {
    const next = (i + cities.length) % cities.length;
    setIndex(next);
    if (focus) pins.current[next]?.focus({ preventScroll: true });
    // Restore the chosen postcard on Back without adding one history entry per tap.
    history.replaceState(history.state, '', '#map-' + cities[next].id);
  }

  return (
    <>
      <section className={styles.atlas} aria-labelledby="home-title">
        <div className={styles.spread}>
          <div className={styles.mapColumn}>
            <h1 id="home-title">{labels.title}</h1>
            <div className={styles.map} role="group" aria-label={labels.choose}>
              <img src="/brand/korea-map.svg" alt="" width="490" height="550" />
              {cities.map((spot, i) => (
                <a
                  key={spot.id}
                  id={'map-' + spot.id}
                  href={spot.href}
                  ref={(el) => {
                    pins.current[i] = el;
                  }}
                  className={styles.pin}
                  role="button"
                  aria-pressed={i === index}
                  aria-controls="postcard regional-guides"
                  data-place={spot.id}
                  data-side={spot.id === 'seoul' || spot.id === 'jeonju' ? 'left' : 'right'}
                  style={{ left: (100 * spot.x) / 490 + '%', top: (100 * spot.y) / 550 + '%' }}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    select(i);
                  }}
                  onKeyDown={(event) => {
                    if (event.altKey || event.ctrlKey || event.metaKey) return;
                    const keys: Record<string, number> = {
                      ArrowLeft: i - 1,
                      ArrowUp: i - 1,
                      ArrowRight: i + 1,
                      ArrowDown: i + 1,
                      Home: 0,
                      End: cities.length - 1,
                      ' ': i,
                    };
                    if (Object.hasOwn(keys, event.key)) {
                      event.preventDefault();
                      select(keys[event.key], true);
                    }
                  }}
                >
                  <span>{spot.label}</span>
                  <i aria-hidden="true" />
                </a>
              ))}
            </div>
            {children}
          </div>
          <div className={styles.mail}>
            <div className={styles.paper}>
              <div id="postcard" data-place={city.id} aria-live="polite" aria-atomic="true">
                <DiscoveryLink href={city.href} className={styles.view} event="home_destination">
                  <img
                    key={city.id}
                    src={city.photo.src}
                    srcSet={city.photo.srcSet}
                    width={city.photo.width}
                    height={city.photo.height}
                    sizes="(max-width: 760px) 87vw, (max-width: 1620px) 48vw, 755px"
                    alt={city.photo.alt}
                    fetchPriority="high"
                  />
                  <span className={styles.script} lang="en">
                    {city.name}
                  </span>
                </DiscoveryLink>
                <div className={styles.copy}>
                  <h2>
                    {city.label}
                    {city.label !== city.nameKo && <span lang="ko">{city.nameKo}</span>}
                  </h2>
                  <p>{city.note}</p>
                  <DiscoveryLink href={city.href} className={styles.visit} event="home_destination">
                    {city.visit} <Icon name="next" />
                  </DiscoveryLink>
                </div>
              </div>
              <img
                className={styles.stamp}
                src="/brand/postage.webp"
                srcSet="/brand/postage-small.webp 270w, /brand/postage.webp 900w"
                sizes="(max-width: 760px) 39vw, (max-width: 1600px) 22vw, 344px"
                width="900"
                height="620"
                alt=""
              />
            </div>
            <div className={styles.pager}>
              <button
                type="button"
                disabled={!ready}
                aria-label={labels.previous}
                onClick={() => select(index - 1)}
              >
                <Icon name="next" />
              </button>
              <a
                href={'/image-credits#' + city.photo.id}
                hrefLang="en"
                aria-label={city.place + ' · ' + labels.credits}
              >
                <Icon name="pin" width="15" height="15" />
                <span>{city.place}</span>
              </a>
              <button
                type="button"
                disabled={!ready}
                aria-label={labels.next}
                onClick={() => select(index + 1)}
              >
                <Icon name="next" />
              </button>
            </div>
          </div>
        </div>
      </section>
      <section className={styles.regional} id="regional-guides" aria-labelledby="regional-title">
        <div className={styles.regionalHead}>
          <h2 id="regional-title">{city.guidesTitle}</h2>
          <DiscoveryLink href={city.href} event="home_destination">
            {labels.all} <Icon name="arrow" />
          </DiscoveryLink>
        </div>
        <div className={styles.picks}>
          {city.guides.map(({ photo, title, href, englishFallback }) => (
            <a href={href} key={href} hrefLang={englishFallback ? 'en' : undefined}>
              <img
                src={photo.src}
                srcSet={photo.srcSet}
                width={photo.width}
                height={photo.height}
                sizes="(max-width: 610px) 90vw, (max-width: 1600px) 29vw, 453px"
                alt={photo.alt}
                style={{ objectPosition: photo.focal }}
                loading="lazy"
                decoding="async"
              />
              <h3>
                <span>
                  {title}
                  {englishFallback && <small> ({labels.english})</small>}
                </span>
                <Icon name="arrow" />
              </h3>
            </a>
          ))}
        </div>
        <details className="home-photo-credits">
          <summary>
            {city.label} · {labels.credits}
          </summary>
          <ul>
            {[city.photo, ...city.guides.map((g) => g.photo)].map((photo) => (
              <li key={photo.id}>
                <a href={'/image-credits#' + photo.id} hrefLang="en">
                  {photo.byline} · {photo.alt}
                </a>
              </li>
            ))}
            <li>
              <a href="/image-credits#postage-stamp" hrefLang="en">
                Korea Experience · Natural Earth
              </a>
            </li>
          </ul>
        </details>
      </section>
    </>
  );
}
