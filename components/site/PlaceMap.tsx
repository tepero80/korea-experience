'use client';
import { useEffect, useRef, useState } from 'react';
import type { Place } from '@/lib/content-types';
import { track } from '@/lib/analytics';
import PlaceDirections from './PlaceDirections';
import { readLocalPlan, writeLocalPlan, type ItineraryStop } from '@/lib/itinerary';
import { EditionLink, useEdition } from '@/components/localized/Edition';
import { LANGUAGES } from '@/lib/i18n';
import { mapCopy } from '@/data/localization/map';
export default function PlaceMap({
  places,
  guideId,
  id = 'places-and-map',
}: {
  places: Place[];
  guideId?: string;
  id?: string;
}) {
  const { locale } = useEdition();
  const t = mapCopy(locale);
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!active || !container.current || !places.length) return;
    let removed = false;
    let map: import('leaflet').Map | undefined;
    void import('leaflet')
      .then((L) => {
        if (removed || !container.current) return;
        map = L.map(container.current, { scrollWheelZoom: false });
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution:
            '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 18,
        })
          .on('tileerror', () => {
            if (!removed) setError(t('tiles'));
          })
          .addTo(map);
        const points: import('leaflet').LatLngExpression[] = places.map((p) => [
          p.latitude,
          p.longitude,
        ]);
        map.fitBounds(L.latLngBounds(points), { padding: [35, 35], maxZoom: 14 });
        for (const p of places) {
          const label = document.createElement('span');
          label.textContent = `${p.name} · ${p.nameKo}`;
          L.circleMarker([p.latitude, p.longitude], {
            radius: 8,
            color: '#20322e',
            fillColor: '#b15a25',
            fillOpacity: 0.95,
            weight: 2,
          })
            .addTo(map)
            .bindPopup(label);
        }
      })
      .catch(() => setError(t('failed')));
    return () => {
      removed = true;
      map?.remove();
    };
  }, [active, places, locale]);
  if (!places.length) return null;
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(t('copied'));
    } catch {
      setMessage(t('blocked'));
    }
  }
  function add(place: Place) {
    try {
      const plan = readLocalPlan(localStorage);
      if (plan.items.length >= 150) return setMessage(t('full'));
      if (plan.items.some((s) => s.placeId === place.id)) {
        setMessage(t('duplicate'));
        return;
      }
      const stop: ItineraryStop = {
        id: crypto.randomUUID(),
        day: 1,
        time: '',
        place: place.name,
        address: place.address || place.nameKo,
        note: '',
        durationMinutes: null,
        travelBufferMinutes: null,
        placeId: place.id,
        ...(guideId ? { sourceGuideId: guideId } : {}),
      };
      writeLocalPlan(localStorage, { ...plan, items: [...plan.items, stop] });
      setMessage(t('added', { place: locale === 'ko' ? place.nameKo : place.name }));
      track('itinerary_place_add', { place_id: place.id });
    } catch (error) {
      setMessage((locale === 'en' ? (error as Error).message + ' ' : '') + t('notSaved'));
    }
  }
  return (
    <section lang={LANGUAGES[locale].tag} className="place-map-section" id={id} tabIndex={-1}>
      <div className="section-heading">
        <div>
          <p className="eyebrow">{t('intro')}</p>
          <h2>{t('title')}</h2>
        </div>
        {!active ? (
          <button
            className="button button-light no-print"
            onClick={() => {
              setActive(true);
              track('map_open', { place_count: places.length });
            }}
          >
            {t('load')}
          </button>
        ) : null}
      </div>
      {active ? (
        <div
          ref={container}
          className="place-map no-print"
          role="region"
          aria-label={t('overview')}
        />
      ) : null}
      <p className="map-notice">{t('notice')}</p>
      {error ? <p role="status">{error}</p> : null}
      <div className="place-list">
        {places.map((p, index) => (
          <div key={p.id} className="place-card">
            <span className="place-number">{index + 1}</span>
            <div>
              <h3 lang="en">{p.name}</h3>
              <p lang="ko" className="korean-address">
                {p.nameKo}
              </p>
              {p.address ? <p lang="ko">{p.address}</p> : null}
              <p lang="en">{p.description}</p>
              {p.accessibilityNote ? (
                <p>
                  <strong>{t('access')}</strong> <span lang="en">{p.accessibilityNote}</span>
                </p>
              ) : null}
              <div className="place-actions">
                <PlaceDirections place={p} />
                <a href={p.officialUrl} target="_blank" rel="noopener noreferrer">
                  {t('reference')} ↗
                </a>
                {p.visitorUrl || p.addressSource ? (
                  <a
                    href={p.visitorUrl || p.addressSource}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t(p.visitorUrl ? 'visitor' : 'address')} ↗
                  </a>
                ) : null}
                {p.accessibilityUrl ? (
                  <a href={p.accessibilityUrl} target="_blank" rel="noopener noreferrer">
                    {t('help')} ↗
                  </a>
                ) : null}
                <button onClick={() => copy(`${p.nameKo}${p.address ? '\n' + p.address : ''}`)}>
                  {t(p.address ? 'copy' : 'query')}
                </button>
                <button
                  onClick={() => add(p)}
                  aria-label={t('add') + ': ' + (locale === 'ko' ? p.nameKo : p.name)}
                >
                  {t('add')}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <p role="status" className="photo-credit">
        {message}
      </p>
      <p>
        <EditionLink href="/tools/itinerary">{t('open')} →</EditionLink>
      </p>
    </section>
  );
}
