'use client';

import { EditionLink, useEdition, usePublicToolResult } from '@/components/localized/Edition';
import { navCopy } from '@/data/localization/navigation';
import { finderCopy } from '@/data/localization/finder';
import type { finderGuideText } from '@/components/localized-tools/finder-guide';
import { LANGUAGES, localizedShareUrl } from '@/lib/i18n';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { EditorialMedia } from '@/lib/media';
import {
  findTrip,
  readTripFinderShare,
  tripFinderChoices,
  tripFinderShareUrl,
  type TripFinderInput,
} from '@/lib/trip-finder';
import { useToolCompletion } from './ToolMeasurement';
import ToolResultShare from './ToolResultShare';
import styles from './TripFinder.module.css';

type Guide = ReturnType<typeof finderGuideText> & {
  region: string;
  destination: string;
  photo: Pick<EditorialMedia, 'id' | 'src' | 'srcSet' | 'width' | 'height' | 'alt' | 'focal'>;
};

function Question({
  label,
  name,
  choices,
  previous,
  onSelect,
}: {
  label: string;
  name: string;
  choices: Record<string, string>;
  previous?: string;
  onSelect?: (value: string) => void;
}) {
  return (
    <fieldset className={styles.question}>
      <legend>{label}</legend>
      <div>
        {Object.entries(choices).map(([value, text]) => (
          <label key={value}>
            <input
              type="radio"
              name={name}
              value={value}
              required
              defaultChecked={previous === value}
              onChange={() => onSelect?.(value)}
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function TripFinder({ guides }: { guides: Record<string, Guide> }) {
  const { locale } = useEdition();
  const t = finderCopy(locale);
  const complete = useToolCompletion();
  const [trip, setTrip] = useState<TripFinderInput | null>(null);
  const [view, setView] = useState<'loading' | 'questions' | 'result'>('loading');
  const [concert, setConcert] = useState(false);
  const [error, setError] = useState('');
  const panel = useRef<HTMLDivElement>(null);

  usePublicToolResult(trip ? tripFinderShareUrl(trip) : undefined);

  useEffect(() => {
    try {
      const shared = readTripFinderShare(location.search);
      setTrip(shared);
      setConcert(shared?.interest === 'concert');
      setView(shared ? 'result' : 'questions');
    } catch {
      setError(t('invalid'));
      setView('questions');
    }
  }, [locale]);

  function switchView(next: 'questions' | 'result') {
    setView(next);
    panel.current?.focus();
    panel.current?.scrollIntoView({ block: 'start' });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answers = tripFinderChoices(new FormData(event.currentTarget));
    setTrip(answers);
    setError('');
    switchView('result');
    complete();
  }

  const day = trip?.interest !== 'concert' ? trip : null;
  const show = trip?.interest === 'concert' ? trip : null;
  return (
    <div ref={panel} tabIndex={-1} className={styles.panel}>
      {view === 'result' && trip ? (
        <Recommendation input={trip} guides={guides} edit={() => switchView('questions')} />
      ) : (
        <form onSubmit={submit}>
          <p>{t('intro')}</p>
          {error ? <p role="alert">{error}</p> : null}
          <fieldset disabled={view === 'loading'}>
            <legend className="sr-only">{t('style')}</legend>
            <Question
              name="interest"
              label={t('interest')}
              choices={{
                food: t('food'),
                history: t('history'),
                water: t('water'),
                concert: t('concert'),
              }}
              previous={trip?.interest}
              onSelect={(value) => setConcert(value === 'concert')}
            />
            {concert ? (
              <div key="concert">
                <Question
                  name="venue"
                  label={t('venue')}
                  choices={{
                    kspo: 'KSPO Dome',
                    gocheok: 'Gocheok Sky Dome',
                    inspire: 'INSPIRE Arena',
                  }}
                  previous={show?.venue}
                />
                <Question
                  name="return"
                  label={t('return')}
                  choices={{ transit: t('transit'), ride: t('ride') }}
                  previous={show?.return}
                />
              </div>
            ) : (
              <div key="outing">
                <Question
                  name="area"
                  label={t('area')}
                  choices={{
                    capital: t('capital'),
                    beyond: t('beyond'),
                  }}
                  previous={day?.area}
                />
                <Question
                  name="pace"
                  label={t('pace')}
                  choices={{ single: t('single'), walk: t('walk') }}
                  previous={day?.pace}
                />
              </div>
            )}
            <button className="button" type="submit">
              {concert ? t('submitConcert') : t('submitDay')}
            </button>
            {view === 'loading' ? <p role="status">{t('loading')}</p> : null}
          </fieldset>
        </form>
      )}
    </div>
  );
}

function Recommendation({
  input,
  guides,
  edit,
}: {
  input: TripFinderInput;
  guides: Record<string, Guide>;
  edit: () => void;
}) {
  const { locale, link } = useEdition();
  const t = finderCopy(locale);
  const trip = findTrip(input, locale);
  const guide = guides[trip.guide];
  const { photo } = guide;
  const title = t('title', { style: trip.style, destination: guide.destination });
  const guidePath = '/blog/' + trip.guide;
  const destination = '/destinations/' + guide.region;
  const english = ' (' + navCopy(locale)('english') + ')';
  return (
    <section aria-labelledby="trip-title">
      <div className={styles.result}>
        <div>
          <p className="eyebrow">{t('style')}</p>
          <h2 id="trip-title">{title}</h2>
          {trip.kind === 'concert' ? (
            <ol className={styles.steps}>
              <li>
                <strong>{t('before')}</strong>
                {t('beforeText')}
              </li>
              <li>
                <strong>{t('arrival')}</strong>
                {trip.arrival}
              </li>
              <li>
                <strong>{t('doors')}</strong>
                {t('doorsText')}
              </li>
              <li>
                <strong>{t('after')}</strong>
                {trip.home}
              </li>
            </ol>
          ) : (
            <p lang={guide.native ? LANGUAGES[locale].tag : 'en'}>{guide.answer}</p>
          )}
          <EditionLink className="inline-content-link" href={guidePath}>
            <span lang={guide.native ? LANGUAGES[locale].tag : 'en'}>{guide.title}</span>
            {!guide.native && english}
          </EditionLink>
        </div>
        <figure>
          <img
            src={photo.src}
            srcSet={photo.srcSet}
            sizes="(max-width: 760px) 90vw, 380px"
            width={photo.width}
            height={photo.height}
            lang="en"
            alt={photo.alt}
            style={{ objectPosition: photo.focal }}
          />
          <figcaption>
            <EditionLink className="inline-content-link" href={'/image-credits#' + photo.id}>
              {t('photo')}
            </EditionLink>
          </figcaption>
        </figure>
      </div>
      <div className="button-row no-print">
        <EditionLink className="button" href={guidePath + '#places-and-map'}>
          {t('map')}
        </EditionLink>
        <EditionLink className="action-button" href={destination}>
          {t('explore', { destination: guide.destination })}
          {link(destination).englishFallback && english}
        </EditionLink>
        <button className="action-button" type="button" onClick={edit}>
          {t('edit')}
        </button>
      </div>
      {guide.canShare && (
        <ToolResultShare
          slug="trip-finder"
          title={title}
          summary={trip.kind === 'concert' ? t('gate') : guide.title}
          facts={trip.kind === 'concert' ? [trip.arrival, trip.home] : [guide.answer, t('confirm')]}
          locale={locale}
          url={localizedShareUrl(locale, tripFinderShareUrl(input))}
        />
      )}
    </section>
  );
}
