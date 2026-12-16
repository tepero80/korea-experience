'use client';
import { useEffect, useState, useId, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { LANGUAGES, localePath, type Locale } from '@/lib/i18n';
import { EditionLink, useEdition, usePublicToolResult } from '@/components/localized/Edition';
import { arrivalCopy } from '@/data/localization/airport';
import { packingCopy } from '@/data/localization/checklist';
import { weatherCopy } from '@/data/localization/rain';
import { plannerCopy } from '@/data/localization/tools';
import { toolCopy, toolCurrency, localizedShareUrl } from '@/components/localized-tools/copy';
import {
  airportOptions,
  calculateBudget,
  comparePass,
  preparationChecklist,
  KRW,
  TRANSPORT_SOURCE,
  type AirportInput,
  type BudgetInput,
} from '@/lib/travel-tools';
import ToolMeasurement, { useToolCompletion } from './ToolMeasurement';
import ItineraryBoard from './ItineraryBoard';
import type { Place } from '@/lib/content-types';
import PlaceMap from './PlaceMap';
import ToolResultShare from './ToolResultShare';
import {
  budgetShareUrl,
  passShareUrl,
  readBudgetShare,
  readPassShare,
  checklistShareUrl,
  readChecklistShare,
  airportShareUrl,
  readAirportShare,
  rainShareUrl,
  readRainShare,
  type RainInput,
} from '@/lib/tool-share';
import contextPlaces from '@/data/places.json';
type Props = { slug: string; title: string; description: string; places: Place[]; locale?: Locale };
function CalculatorForm({
  ready,
  onSubmit,
  children,
  locale = 'en',
}: {
  ready: boolean;
  onSubmit: (event: FormEvent) => void;
  children: ReactNode;
  locale?: Locale;
}) {
  return (
    <form onSubmit={onSubmit}>
      <fieldset className="tool-form calculator-fields" disabled={!ready}>
        {children}
        {!ready && (
          <p className="field-note" role="status">
            {toolCopy(locale)('loading')}
          </p>
        )}
      </fieldset>
    </form>
  );
}

function NumberField({
  name,
  label,
  value,
  set,
  min = 0,
  max = 10000000,
}: {
  name: string;
  label: string;
  value: number;
  set: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label className="field" htmlFor={name}>
      <span>{label}</span>
      <input
        id={name}
        type="number"
        min={min}
        max={max}
        step="1"
        required
        value={Number.isFinite(value) ? value : ''}
        onChange={(e) => set(e.currentTarget.valueAsNumber)}
      />
    </label>
  );
}
function Select({
  name,
  label,
  value,
  set,
  options,
}: {
  name: string;
  label: string;
  value: string;
  set: (v: string) => void;
  options: [string, string][];
}) {
  const controlId = useId();
  return (
    <div className="field">
      <label htmlFor={controlId}>{label}</label>
      <select id={controlId} name={name} value={value} onChange={(e) => set(e.target.value)}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}
function Pass({ locale }: { locale: Locale }) {
  const t = toolCopy(locale);
  const money = toolCurrency(locale);
  const complete = useToolCompletion();
  const [ready, setReady] = useState(false);
  const [days, setDays] = useState(3),
    [travelers, setTravelers] = useState(1),
    [regularCardCost, setRegularCardCost] = useState(0),
    [journeys, setJourneys] = useState(8),
    [fare, setFare] = useState(1550),
    [card, setCard] = useState(true),
    [excluded, setExcluded] = useState(0),
    [result, setResult] = useState<ReturnType<typeof comparePass>>();
  const [error, setError] = useState('');
  useEffect(() => {
    try {
      const input = readPassShare(window.location.search);
      if (!input) return;
      setDays(input.days);
      setJourneys(input.journeys);
      setFare(input.averageFare);
      setCard(input.needsCard);
      setExcluded(input.uncoveredCost);
      setTravelers(input.travelers!);
      setRegularCardCost(input.regularCardCost!);
      setResult(comparePass(input));
    } catch {
      setError(toolCopy(locale)('sharedBad'));
    } finally {
      setReady(true);
    }
  }, [locale]);
  usePublicToolResult(result && passShareUrl(result.assumptions));
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      setResult(
        comparePass({
          days,
          journeys,
          averageFare: fare,
          needsCard: card,
          uncoveredCost: excluded,
          travelers,
          regularCardCost,
        }),
      );
      setError('');
      complete();
    } catch (e) {
      setError(locale === 'en' ? (e as Error).message : t('calcError'));
    }
  }
  return (
    <>
      <aside className="source-box">
        <strong>{t('passOnly')}</strong>
        <p>
          {t('passCovered')}{' '}
          <a href={TRANSPORT_SOURCE.url} target="_blank" rel="noopener noreferrer">
            {t('passCheckFirst')}
          </a>
        </p>
      </aside>
      <CalculatorForm locale={locale} ready={ready} onSubmit={submit}>
        <NumberField
          name="pass-travelers"
          label={t('fareTravelers')}
          value={travelers}
          set={setTravelers}
          min={1}
          max={30}
        />
        <NumberField
          name="pass-days"
          label={t('passDays')}
          value={days}
          set={setDays}
          min={1}
          max={7}
        />
        <NumberField
          name="journeys"
          label={t('journeys')}
          value={journeys}
          set={setJourneys}
          max={150}
        />
        <NumberField
          name="fare"
          label={t('fare')}
          value={fare}
          set={setFare}
          min={1}
          max={100000}
        />
        <NumberField name="excluded" label={t('uncovered')} value={excluded} set={setExcluded} />
        <NumberField
          name="regular-card-cost"
          label={t('cardCost')}
          value={regularCardCost}
          set={setRegularCardCost}
          max={100000}
        />
        <label className="check-field">
          <input type="checkbox" checked={card} onChange={(e) => setCard(e.target.checked)} />
          {t('newPass')}
        </label>
        <p className="field-note">{t('passInstructions')}</p>
        <button className="button" type="submit">
          {t('comparePass')}
        </button>
        {error ? <p role="alert">{error}</p> : null}
      </CalculatorForm>
      {result ? (
        <section className="tool-result" aria-live="polite">
          {JSON.stringify({
            days,
            journeys,
            averageFare: fare,
            needsCard: card,
            uncoveredCost: excluded,
            travelers,
            regularCardCost,
          }) !== JSON.stringify(result.assumptions) ? (
            <p className="calculation-stale" role="status">
              {t('stalePass')}
            </p>
          ) : null}
          <p className="eyebrow">{t('perJourneys', { journeys: result.assumptions.journeys })}</p>
          <h2>
            {result.saving > 0
              ? t('passSaves', { amount: money.format(result.saving) })
              : result.saving === 0
                ? t('equalCosts')
                : t('regularSaves', { amount: money.format(-result.saving) })}
          </h2>
          <dl className="cost-list">
            <div>
              <dt>
                {t('passLength', { days: result.pass.days })}{' '}
                {result.assumptions.needsCard ? t('addNewCard') : ''}
              </dt>
              <dd>{money.format(result.passCost)}</dd>
            </div>
            <div>
              <dt>{t('eligibleFares')}</dt>
              <dd>{money.format(result.regularFareCost)}</dd>
            </div>
            <div>
              <dt>{t('regularCard')}</dt>
              <dd>{money.format(result.assumptions.regularCardCost)}</dd>
            </div>
            <div>
              <dt>{t('passOther')}</dt>
              <dd>{money.format(result.passTripTotal)}</dd>
            </div>
            <div>
              <dt>{t('regularOther')}</dt>
              <dd>{money.format(result.regularTripTotal)}</dd>
            </div>
          </dl>
          <h3>{t('party', { count: result.assumptions.travelers })}</h3>
          <dl className="cost-list">
            <div>
              <dt>{t('partyPass', { count: result.newCards })}</dt>
              <dd>{money.format(result.groupPassTripTotal)}</dd>
            </div>
            <div>
              <dt>{t('partyRegular')}</dt>
              <dd>{money.format(result.groupRegularTripTotal)}</dd>
            </div>
            <div>
              <dt>{result.groupSaving >= 0 ? t('partyPassSaving') : t('partyRegularSaving')}</dt>
              <dd>{money.format(Math.abs(result.groupSaving))}</dd>
            </div>
          </dl>
          <p>{t('breakEven', { count: result.breakEvenJourneys })}</p>
          <p>{t('passRounding')}</p>
          <ToolResultShare
            slug="transit-pass"
            locale={locale}
            url={localizedShareUrl(locale, passShareUrl(result.assumptions))}
            checkedAt={TRANSPORT_SOURCE.checkedAt}
            title={t('passShareTitle')}
            summary={t('passSummary', {
              travelers: result.assumptions.travelers,
              days: result.assumptions.days,
              journeys: result.assumptions.journeys,
              fare: money.format(result.assumptions.averageFare),
            })}
            facts={[
              t('passFacts', {
                pass: money.format(result.groupPassTripTotal),
                regular: money.format(result.groupRegularTripTotal),
                cards: result.newCards,
              }),
              t('passFactsPer', {
                pass: money.format(result.passCost),
                regular: money.format(result.assumptions.regularCardCost),
                other: money.format(result.assumptions.uncoveredCost),
              }),
            ]}
          />
        </section>
      ) : null}
      <aside className="source-box">
        <h2>{t('coverage')}</h2>
        <p>{t('passOptions')}</p>
        <p>{t('exclusions')}</p>
        <a href={TRANSPORT_SOURCE.url} target="_blank" rel="noopener noreferrer">
          {t('officialCoverage')}
        </a>
        <p>{t('checked', { date: TRANSPORT_SOURCE.checkedAt })}</p>
      </aside>
    </>
  );
}
const budgetBreakdownCopy = {
  accommodation: 'budgetAccommodation',
  food: 'budgetFoodTotal',
  transport: 'budgetTransportTotal',
  activities: 'budgetActivitiesTotal',
  oneOff: 'budgetOtherTotal',
  buffer: 'budgetBufferTotal',
} as const;
function Budget({ locale }: { locale: Locale }) {
  const t = toolCopy(locale);
  const money = toolCurrency(locale);
  const complete = useToolCompletion();
  const [ready, setReady] = useState(false);
  const [v, setV] = useState<BudgetInput>({
    days: 7,
    nights: 6,
    travelers: 2,
    rooms: 1,
    roomNight: 120000,
    foodDay: 35000,
    transportDay: 10000,
    activitiesDay: 20000,
    oneOff: 100000,
    bufferPercent: 15,
  });
  const [r, setR] = useState<ReturnType<typeof calculateBudget>>(),
    [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  usePublicToolResult(submitted && r ? budgetShareUrl(r.assumptions) : undefined);
  const [comparison, setComparison] = useState<ReturnType<typeof calculateBudget>>();
  const [saveNote, setSaveNote] = useState('');
  useEffect(() => {
    try {
      const shared = readBudgetShare(location.search);
      if (shared) {
        setV(shared);
        setR(calculateBudget(shared));
        setSaveNote(toolCopy(locale)('budgetShared'));
        return;
      }
      const saved = localStorage.getItem('ke-budget-v1');
      if (!saved) return;
      const data = JSON.parse(saved);
      if (data.version !== 1) return;
      const result = calculateBudget(data.input);
      setV(result.assumptions);
      setR(result);
      setSaveNote(toolCopy(locale)('budgetReopened'));
    } catch {
      setSaveNote(toolCopy(locale)('budgetLoadError'));
    } finally {
      setReady(true);
    }
  }, [locale]);
  const fields: [keyof BudgetInput, string, number, number][] = [
    ['days', t('budgetDays'), 1, 90],
    ['nights', t('budgetNights'), 0, 90],
    ['travelers', t('budgetTravelers'), 1, 30],
    ['rooms', t('budgetRooms'), 1, 30],
    ['roomNight', t('budgetRoomNight'), 0, 10000000],
    ['foodDay', t('budgetFood'), 0, 10000000],
    ['transportDay', t('budgetTransport'), 0, 10000000],
    ['activitiesDay', t('budgetActivities'), 0, 10000000],
    ['oneOff', t('budgetOther'), 0, 10000000],
    ['bufferPercent', t('budgetBuffer'), 0, 100],
  ];
  const stale = r && fields.some(([key]) => v[key] !== r.assumptions[key]);
  return (
    <>
      <section className="budget-start" aria-labelledby="budget-start-title">
        <h2 id="budget-start-title">{t('budgetStart')}</h2>
        <p>{t('budgetStartNote')}</p>
        <div className="button-row">
          {[
            {
              label: t('budgetLean'),
              roomNight: 80000,
              foodDay: 25000,
              transportDay: 10000,
              activitiesDay: 10000,
            },
            {
              label: t('budgetComfort'),
              roomNight: 120000,
              foodDay: 35000,
              transportDay: 10000,
              activitiesDay: 20000,
            },
            {
              label: t('budgetBig'),
              roomNight: 200000,
              foodDay: 60000,
              transportDay: 15000,
              activitiesDay: 40000,
            },
          ].map(({ label, ...costs }) => (
            <button
              type="button"
              className="action-button"
              key={label}
              disabled={!ready}
              onClick={() => setV((current) => ({ ...current, ...costs }))}
            >
              {label}
            </button>
          ))}
        </div>
      </section>
      <CalculatorForm
        locale={locale}
        ready={ready}
        onSubmit={(e) => {
          e.preventDefault();
          try {
            const result = calculateBudget(v);
            setR(result);
            setSubmitted(true);
            setError('');
            try {
              localStorage.setItem(
                'ke-budget-v1',
                JSON.stringify({ version: 1, input: result.assumptions }),
              );
              setSaveNote(t('budgetSaved'));
            } catch {
              setSaveNote(t('budgetSaveError'));
            }
            complete();
          } catch (e) {
            setError(locale === 'en' ? (e as Error).message : t('calcError'));
          }
        }}
      >
        {fields.slice(0, 5).map(([key, label, min, max]) => (
          <NumberField
            key={key}
            name={key}
            label={label}
            value={v[key]}
            min={min}
            max={max}
            set={(n) => setV({ ...v, [key]: n })}
          />
        ))}
        <p className="field-wide field-note">
          {t('budgetCurrent', {
            food: money.format(v.foodDay),
            transport: money.format(v.transportDay),
            activities: money.format(v.activitiesDay),
            other: money.format(v.oneOff),
            buffer: v.bufferPercent,
          })}
        </p>
        <details className="field-wide budget-assumptions">
          <summary>{t('budgetAdjust')}</summary>
          <div className="tool-form">
            {fields.slice(5).map(([key, label, min, max]) => (
              <NumberField
                key={key}
                name={key}
                label={label}
                value={v[key]}
                min={min}
                max={max}
                set={(n) => setV((current) => ({ ...current, [key]: n }))}
              />
            ))}
          </div>
        </details>
        <p className="field-note">{t('budgetInstructions')}</p>
        <button className="button" type="submit">
          {t('budgetCalculate')}
        </button>
        {error ? <p role="alert">{error}</p> : null}
      </CalculatorForm>
      <p role="status">{saveNote}</p>
      {r ? (
        <section className="tool-result" aria-live="polite">
          {stale ? (
            <p className="calculation-stale" role="status">
              {t('budgetStale')}
            </p>
          ) : null}
          <p className="eyebrow">{t('budgetEstimate')}</p>
          <h2>{t('budgetTotal', { cost: money.format(r.total) })}</h2>
          <p>
            {t('budgetPer', {
              cost: money.format(r.perPerson),
              people: r.assumptions.travelers,
              rooms: r.assumptions.rooms,
              roomLabel: r.assumptions.rooms === 1 ? 'room' : 'rooms',
              nights: r.assumptions.nights,
              days: r.assumptions.days,
            })}
          </p>
          {!stale ? (
            <a className="action-button no-print" href="#share-budget">
              {plannerCopy(locale)('shareBudget')}
            </a>
          ) : null}
          <dl className="cost-list">
            {(
              ['accommodation', 'food', 'transport', 'activities', 'oneOff', 'buffer'] as const
            ).map((key) => (
              <div key={key}>
                <dt>{t(budgetBreakdownCopy[key])}</dt>
                <dd>{money.format(r[key])}</dd>
              </div>
            ))}
          </dl>
          <p>{t('budgetFormula')}</p>
          <button className="action-button no-print" onClick={() => window.print()}>
            {t('print')}
          </button>{' '}
          <button className="action-button no-print" onClick={() => setComparison(r)}>
            {t('budgetKeep')}
          </button>
          {comparison ? (
            <aside className="scenario-comparison">
              <h3>{t('budgetCompare')}</h3>
              <p>
                {t('budgetScenarios', {
                  kept: money.format(comparison.total),
                  keptPeople: comparison.assumptions.travelers,
                  keptDays: comparison.assumptions.days,
                  now: money.format(r.total),
                  nowPeople: r.assumptions.travelers,
                  nowDays: r.assumptions.days,
                })}
              </p>
              <p>
                {t(r.total >= comparison.total ? 'budgetMore' : 'budgetLess', {
                  cost: money.format(Math.abs(r.total - comparison.total)),
                })}
              </p>
            </aside>
          ) : null}
          {!stale ? (
            <div className="no-print scroll-mt-24" id="share-budget" tabIndex={-1}>
              <p>{plannerCopy(locale)('budgetHint')}</p>
              <ToolResultShare
                slug="trip-budget"
                locale={locale}
                url={localizedShareUrl(locale, budgetShareUrl(r.assumptions))}
                title={t('budgetShareTitle', { cost: money.format(r.total) })}
                summary={t('budgetShareSummary', {
                  people: r.assumptions.travelers,
                  days: r.assumptions.days,
                  nights: r.assumptions.nights,
                  rooms: r.assumptions.rooms,
                })}
                facts={[
                  t('budgetShareFacts', {
                    room: money.format(r.assumptions.roomNight),
                    food: money.format(r.assumptions.foodDay),
                  }),
                  t('budgetShareOther', { buffer: r.assumptions.bufferPercent }),
                ]}
              />
            </div>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
function Airport({ locale }: { locale: Locale }) {
  const t = arrivalCopy(locale);
  const complete = useToolCompletion();
  const [ready, setReady] = useState(false);
  const [v, setV] = useState<AirportInput>({
    terminal: 'T1',
    readyTime: '17:00',
    area: 'central',
    people: 2,
    bags: 2,
    stepFree: false,
  });
  const [calculated, setR] = useState<ReturnType<typeof airportOptions>>(),
    [error, setError] = useState('');
  useEffect(() => {
    try {
      const shared = readAirportShare(location.search);
      if (shared) {
        setV(shared);
        setR(airportOptions(shared, locale));
      }
    } catch {
      setError(t('invalid'));
    } finally {
      setReady(true);
    }
  }, [locale]);
  usePublicToolResult(calculated && airportShareUrl(calculated.assumptions));
  const r =
    calculated && JSON.stringify(calculated.assumptions) === JSON.stringify(v)
      ? calculated
      : undefined;
  const summary =
    r &&
    t('summary', {
      terminal: r.assumptions.terminal,
      time: r.assumptions.readyTime,
      people: r.assumptions.people,
      bags: r.assumptions.bags,
    });
  return (
    <>
      <CalculatorForm
        locale={locale}
        ready={ready}
        onSubmit={(e) => {
          e.preventDefault();
          try {
            setR(airportOptions(v, locale));
            setError('');
            complete();
          } catch (e) {
            setError(t('invalid'));
          }
        }}
      >
        <Select
          name="terminal"
          label={t('terminal')}
          value={v.terminal}
          set={(terminal) => setV({ ...v, terminal: terminal as 'T1' | 'T2' })}
          options={[
            ['T1', t('incheon', { n: 1 })],
            ['T2', t('incheon', { n: 2 })],
          ]}
        />
        <label className="field" htmlFor="ready">
          <span>{t('time')}</span>
          <input
            id="ready"
            required
            type="time"
            value={v.readyTime}
            onInput={(e) => {
              const readyTime = e.currentTarget.value;
              setV((current) => ({ ...current, readyTime }));
            }}
          />
        </label>
        <Select
          name="area"
          label={t('area')}
          value={v.area}
          set={(area) => setV({ ...v, area: area as AirportInput['area'] })}
          options={[
            ['central', t('central')],
            ['hongdae', t('hongdae')],
            ['gangnam', t('gangnam')],
            ['other', t('other')],
          ]}
        />
        <NumberField
          name="party"
          label={t('travelers')}
          value={v.people}
          set={(people) => setV({ ...v, people })}
          min={1}
          max={15}
        />
        <NumberField
          name="bags"
          label={t('bags')}
          value={v.bags}
          set={(bags) => setV({ ...v, bags })}
          max={30}
        />
        <label className="check-field">
          <input
            type="checkbox"
            checked={v.stepFree}
            onChange={(e) => setV({ ...v, stepFree: e.target.checked })}
          />
          {t('stepFree')}
        </label>
        <p className="field-note">{t('hint')}</p>
        <button className="button" type="submit">
          {t('submit')}
        </button>
        {error ? <p role="alert">{error}</p> : null}
      </CalculatorForm>
      {r ? (
        <section className="tool-result" aria-live="polite">
          <p className="eyebrow">{t('shortlist')}</p>
          <p>{summary}</p>
          <h2>{r.overnight ? t('overnight') : t('door')}</h2>
          <div className="decision-options">
            {r.options.map((o, i) => (
              <div key={o.id}>
                <span className="eyebrow">{t('check', { n: i + 1 })}</span>
                <h3>{o.title}</h3>
                <p>{o.fit}</p>
                <p>
                  <strong>{t('verify')}</strong> {o.verify}
                </p>
              </div>
            ))}
          </div>
          <ul>
            {r.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <ToolResultShare
            slug="airport-transfer"
            locale={locale}
            title={t('shareTitle')}
            summary={summary + ' · ' + t(r.assumptions.area)}
            url={localizedShareUrl(locale, airportShareUrl(r.assumptions))}
            facts={[r.options[0].title, t('shareNote')]}
          />
        </section>
      ) : null}
      <aside className="source-box">
        <h2>{t('confirm')}</h2>
        <p>{t('last')}</p>
        <p>
          <a
            href={
              v.terminal === 'T1'
                ? 'https://www.airportrailroad.com/train/normal/info/100/0'
                : 'https://www.airportrailroad.com/train/normal/info/110/0'
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('arex', { terminal: v.terminal })} ↗
          </a>{' '}
          ·{' '}
          <a
            href={
              v.terminal === 'T1'
                ? 'https://airport.kr/ap_en/1507/subview.do'
                : 'https://airport.kr/ap_en/1510/subview.do'
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('busLink', { terminal: v.terminal })} ↗
          </a>
        </p>
        <p>
          <a
            href="https://airport.kr/ap_en/1502/subview.do"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('airportLink')} ↗
          </a>{' '}
          ·{' '}
          <a
            href="https://airport.kr/ap_en/1515/subview.do"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('taxiLink')} ↗
          </a>
        </p>
        <p>
          {t('checked')}{' '}
          <EditionLink href="/blog/airport-limousine-bus-vs-arex-express-train">
            {t('compare')}
          </EditionLink>
        </p>
      </aside>
    </>
  );
}
function Packing({ locale }: { locale: Locale }) {
  const t = packingCopy(locale);
  const monthFormat = new Intl.DateTimeFormat(LANGUAGES[locale].tag, {
    month: 'long',
    timeZone: 'UTC',
  });
  const months = Array.from({ length: 12 }, (_, i): [string, string] => [
    String(i + 1),
    monthFormat.format(new Date(Date.UTC(2026, i, 1))),
  ]);

  const complete = useToolCompletion();
  const shareId = useId();
  const [monthOnly, setMonthOnly] = useState(false);
  const [month, setMonth] = useState(11),
    [needs, setNeeds] = useState({ children: false, dietary: false, accessibility: false }),
    [done, setDone] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false),
    [storageBlocked, setStorageBlocked] = useState(false),
    [storageNote, setStorageNote] = useState('');
  useEffect(() => {
    let shared = null;
    try {
      shared = readChecklistShare(location.search);
    } catch {
      setStorageNote(t('invalid'));
      setStorageBlocked(true);
      setLoaded(true);
      return;
    }
    if (shared) {
      setMonth(shared.month);
      setNeeds({
        children: shared.children,
        dietary: shared.dietary,
        accessibility: shared.accessibility,
      });
      // Opening a shared list must not replace the owner's saved progress.
      setStorageBlocked(true);
      setStorageNote(t('shared'));
      setLoaded(true);
      return;
    }
    try {
      const raw = localStorage.getItem('ke-checklist-v1');
      if (raw) {
        const saved = JSON.parse(raw);
        if (
          saved.version !== 1 ||
          !Number.isInteger(saved.month) ||
          saved.month < 1 ||
          saved.month > 12 ||
          !saved.needs ||
          !['children', 'dietary', 'accessibility'].every(
            (k) => typeof saved.needs[k] === 'boolean',
          ) ||
          !Array.isArray(saved.done) ||
          saved.done.length > 30 ||
          !saved.done.every((id: unknown) => typeof id === 'string' && /^[a-z-]+$/.test(id))
        )
          throw Error();
        setMonth(saved.month);
        setNeeds(saved.needs);
        setDone([...new Set<string>(saved.done)]);
        setStorageNote(t('reopened'));
      }
    } catch {
      setStorageBlocked(true);
      setStorageNote(t('readError'));
    }
    setLoaded(true);
  }, [locale]);
  useEffect(() => {
    if (!loaded || storageBlocked) return;
    try {
      localStorage.setItem('ke-checklist-v1', JSON.stringify({ version: 1, month, needs, done }));
      setStorageNote(t('saved'));
    } catch {
      setStorageNote(t('writeError'));
    }
  }, [loaded, storageBlocked, month, needs, done, locale]);
  const r = preparationChecklist(month, needs, locale);
  const publicNeeds = monthOnly ? { children: false, dietary: false, accessibility: false } : needs;
  const shareUrl = localizedShareUrl(locale, checklistShareUrl({ month, ...publicNeeds }));
  const monthName = months[month - 1][1];
  return (
    <>
      <div className="tool-form">
        <Select
          name="month"
          label={t('month')}
          value={String(month)}
          set={(v) => {
            setMonth(Number(v));
            setDone([]);
          }}
          options={months}
        />
        {(['children', 'dietary', 'accessibility'] as const).map((key) => (
          <label className="check-field" key={key}>
            <input
              type="checkbox"
              checked={needs[key]}
              onChange={(e) => setNeeds({ ...needs, [key]: e.target.checked })}
            />
            {t(key)}
          </label>
        ))}
      </div>
      <p role="status">{storageNote}</p>
      <section className="tool-result">
        <p className="eyebrow">{t('adapted')}</p>
        <h2>
          {t('complete', {
            n: done.filter((id) => r.items.some((i) => i.id === id)).length,
            total: r.items.length,
          })}
        </h2>
        <a className="action-button no-print" href={'#' + shareId}>
          {t('share')}
        </a>
        <ul className="checklist">
          {r.items.map((i) => (
            <li key={i.id}>
              <label>
                <input
                  type="checkbox"
                  checked={done.includes(i.id)}
                  onChange={(e) => {
                    setDone(e.target.checked ? [...done, i.id] : done.filter((x) => x !== i.id));
                    if (e.target.checked) complete();
                  }}
                />
                <span>
                  <small>{i.group}</small>
                  {i.text}
                </span>
              </label>
            </li>
          ))}
        </ul>
        <p>{t('progress')}</p>
        <button className="action-button no-print" onClick={() => window.print()}>
          {t('print')}
        </button>
        <p>
          <a href="https://www.visa.go.kr/" target="_blank" rel="noopener noreferrer">
            {t('visa')} ↗
          </a>{' '}
          ·{' '}
          <a href="https://www.weather.go.kr/eng/" target="_blank" rel="noopener noreferrer">
            {t('kma')} ↗
          </a>
        </p>
        <div id={shareId} tabIndex={-1} className="no-print scroll-mt-24">
          <p>{t('fresh', { month: monthName })}</p>
          {Object.values(needs).some(Boolean) ? (
            <label className="check-field">
              <input
                type="checkbox"
                checked={monthOnly}
                onChange={(event) => setMonthOnly(event.target.checked)}
              />
              {t('monthOnly')}
            </label>
          ) : null}
          <ToolResultShare
            key={shareUrl}
            slug="packing-checklist"
            locale={locale}
            title={t('title', { month: monthName })}
            summary={[
              ...(['children', 'dietary', 'accessibility'] as const)
                .filter((k) => publicNeeds[k])
                .map((k) => t(k)),
              t('start'),
            ].join(' · ')}
            url={shareUrl}
            facts={[r.items.find((i) => i.id === r.season)!.text, t('confirm')]}
          />
        </div>
      </section>
    </>
  );
}
function Rain({
  places,
  embedded = false,
  locale,
}: {
  places: Place[];
  embedded?: boolean;
  locale: Locale;
}) {
  const t = weatherCopy(locale);
  const complete = useToolCompletion();
  const [region, setRegion] = useState<RainInput['region']>('central'),
    [interest, setInterest] = useState<RainInput['interest']>('museum'),
    [shareError, setShareError] = useState('');
  useEffect(() => {
    try {
      const shared = readRainShare(location.search);
      if (shared) {
        setRegion(shared.region);
        setInterest(shared.interest);
      }
    } catch {
      setShareError(t('invalid'));
    }
  }, [locale]);
  const shareUrl = localizedShareUrl(locale, rainShareUrl({ region, interest }));
  usePublicToolResult(shareUrl);
  const heading = t(
    interest === 'market' ? 'marketTitle' : region === 'central' ? 'craftTitle' : 'nationalTitle',
  );
  const ids =
    interest === 'museum'
      ? region === 'central'
        ? ['seoul-craft-museum']
        : ['national-museum-korea']
      : ['gwangjang-market'];
  return (
    <>
      <div className="tool-form">
        <Select
          name="rain-region"
          label={t('area')}
          value={region}
          set={(v) => {
            setRegion(v as RainInput['region']);
            complete();
          }}
          options={[
            ['central', t('central')],
            ['other', t('other')],
          ]}
        />
        <Select
          name="rain-interest"
          label={t('priority')}
          value={interest}
          set={(v) => {
            setInterest(v as RainInput['interest']);
            complete();
          }}
          options={[
            ['museum', t('museum')],
            ['market', t('market')],
          ]}
        />
      </div>
      {shareError ? <p role="status">{shareError}</p> : null}
      <section className="tool-result">
        <p className="eyebrow">{t('feature')}</p>
        <h2>{heading}</h2>
        <p>{t(interest === 'museum' ? 'museumNote' : 'marketNote')}</p>
        <ol>
          <li>{t('check')}</li>
          <li>{t('entrance')}</li>
          <li>{t('meal')}</li>
          <li>{t('stay')}</li>
        </ol>
        <p className="map-notice">{t('notice')}</p>
      </section>
      <PlaceMap
        places={places.filter((p) => ids.includes(p.id))}
        id={embedded ? 'helper-weather-map' : 'places-and-map'}
      />
      <ToolResultShare
        slug="rainy-day"
        locale={locale}
        title={t('title')}
        url={shareUrl}
        summary={heading}
        facts={[t('check'), t('outdoors')]}
      />
    </>
  );
}
export function ContextTravelTool({
  slug,
}: {
  slug: 'airport-transfer' | 'packing-checklist' | 'rainy-day';
}) {
  const { locale } = useEdition();
  return (
    <ToolMeasurement key={slug} tool={slug}>
      {slug === 'airport-transfer' ? (
        <Airport locale={locale} />
      ) : slug === 'packing-checklist' ? (
        <Packing locale={locale} />
      ) : (
        <Rain locale={locale} places={contextPlaces as Place[]} embedded />
      )}
    </ToolMeasurement>
  );
}
export default function TravelTool({ slug, title, description, places, locale = 'en' }: Props) {
  const t = toolCopy(locale);
  return (
    <div className="wrap tool-page">
      <nav className="breadcrumbs" aria-label={t('breadcrumb')}>
        <Link href={localePath(locale, '/tools')}>{t('travelTools')}</Link>
        <span>/</span>
        <span>{title}</span>
      </nav>
      <header className="page-intro">
        <p className="eyebrow">{t('travelDecision')}</p>
        <h1 className="section-title">{title}</h1>
        <p>{description}</p>
      </header>
      <ToolMeasurement key={slug} tool={slug} className="tool-workspace">
        {slug === 'airport-transfer' ? (
          <Airport locale={locale} />
        ) : slug === 'transit-pass' ? (
          <Pass locale={locale} />
        ) : slug === 'trip-budget' ? (
          <Budget locale={locale} />
        ) : slug === 'itinerary' ? (
          <ItineraryBoard locale={locale} />
        ) : slug === 'packing-checklist' ? (
          <Packing locale={locale} />
        ) : (
          <Rain locale={locale} places={places} />
        )}
      </ToolMeasurement>
      <aside className="tool-footnote">
        <p>{t('toolNote')}</p>
        <EditionLink href="/editorial-policy" hrefLang={locale === 'en' ? undefined : 'en'}>
          {t('editorial')}
          {locale !== 'en' ? (
            <>
              {' '}
              <span lang="en">(English)</span>
            </>
          ) : null}
        </EditionLink>
      </aside>
    </div>
  );
}
