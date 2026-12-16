'use client';

import Link from 'next/link';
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

type Guide = {
  region: string;
  destination: string;
  title: string;
  answer: string;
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
  const complete = useToolCompletion();
  const [trip, setTrip] = useState<TripFinderInput | null>(null);
  const [view, setView] = useState<'loading' | 'questions' | 'result'>('loading');
  const [concert, setConcert] = useState(false);
  const [error, setError] = useState('');
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const shared = readTripFinderShare(location.search);
      setTrip(shared);
      setConcert(shared?.interest === 'concert');
      setView(shared ? 'result' : 'questions');
    } catch {
      setError('We could not read these shared choices. Pick your own below.');
      setView('questions');
    }
  }, []);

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
          <p>
            Answer three questions to match your travel style to a Korean destination or plan a
            concert night.
          </p>
          {error ? <p role="alert">{error}</p> : null}
          <fieldset disabled={view === 'loading'}>
            <legend className="sr-only">Your travel style</legend>
            <Question
              name="interest"
              label="1. What would you plan your day around?"
              choices={{
                food: 'Food markets',
                history: 'History',
                water: 'Waterfront walks',
                concert: 'K-pop concert',
              }}
              previous={trip?.interest}
              onSelect={(value) => setConcert(value === 'concert')}
            />
            {concert ? (
              <div key="concert">
                <Question
                  name="venue"
                  label="2. Which venue is on your ticket?"
                  choices={{
                    kspo: 'KSPO Dome',
                    gocheok: 'Gocheok Sky Dome',
                    inspire: 'INSPIRE Arena',
                  }}
                  previous={show?.venue}
                />
                <Question
                  name="return"
                  label="3. How will you get back?"
                  choices={{ transit: 'Public transport', ride: 'A prearranged ride' }}
                  previous={show?.return}
                />
              </div>
            ) : (
              <div key="outing">
                <Question
                  name="area"
                  label="2. Where would you like to explore?"
                  choices={{
                    capital: 'Seoul and nearby cities',
                    beyond: 'Beyond the capital area',
                  }}
                  previous={day?.area}
                />
                <Question
                  name="pace"
                  label="3. What pace sounds good?"
                  choices={{ single: 'One main stop', walk: 'A longer walk' }}
                  previous={day?.pace}
                />
              </div>
            )}
            <button className="button" type="submit">
              {concert ? 'Plan my concert night' : 'Find my day'}
            </button>
            {view === 'loading' ? <p role="status">Loading trip finder…</p> : null}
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
  const trip = findTrip(input);
  const guide = guides[trip.guide];
  const { photo } = guide;
  const title = `${trip.style} in ${guide.destination}`;
  const guidePath = '/blog/' + trip.guide;
  return (
    <section aria-labelledby="trip-title">
      <div className={styles.result}>
        <div>
          <p className="eyebrow">Your travel style</p>
          <h2 id="trip-title">{title}</h2>
          {trip.kind === 'concert' ? (
            <ol className={styles.steps}>
              <li>
                <strong>Before leaving</strong>Check ticket access, the entry deadline and your
                return plan against the organizer’s notice.
              </li>
              <li>
                <strong>On arrival</strong>
                {trip.arrival}
              </li>
              <li>
                <strong>Before doors open</strong>Find your assigned gate and agree on a meeting
                point outside the crowd.
              </li>
              <li>
                <strong>After the show</strong>
                {trip.home}
              </li>
            </ol>
          ) : (
            <p>{guide.answer}</p>
          )}
          <Link className="inline-content-link" href={guidePath}>
            {guide.title}
          </Link>
        </div>
        <figure>
          <img
            src={photo.src}
            srcSet={photo.srcSet}
            sizes="(max-width: 760px) 90vw, 380px"
            width={photo.width}
            height={photo.height}
            alt={photo.alt}
            style={{ objectPosition: photo.focal }}
          />
          <figcaption>
            <Link className="inline-content-link" href={'/image-credits#' + photo.id}>
              Photo credit
            </Link>
          </figcaption>
        </figure>
      </div>
      <div className="button-row no-print">
        <Link className="button" href={guidePath + '#places-and-map'}>
          Map and save stops
        </Link>
        <Link className="action-button" href={'/destinations/' + guide.region}>
          Explore {guide.destination}
        </Link>
        <button className="action-button" type="button" onClick={edit}>
          Change my answers
        </button>
      </div>
      <ToolResultShare
        slug="trip-finder"
        title={title}
        summary={
          trip.kind === 'concert'
            ? 'Confirm your gate and return plan with the organizer before you go.'
            : guide.title
        }
        facts={
          trip.kind === 'concert'
            ? [trip.arrival, trip.home]
            : [guide.answer, 'Check opening hours and the journey back for your travel date.']
        }
        url={tripFinderShareUrl(input)}
      />
    </section>
  );
}
