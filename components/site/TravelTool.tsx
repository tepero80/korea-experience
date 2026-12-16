'use client';
import { useEffect, useState, useId, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { localePath, type Locale } from '@/lib/i18n';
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
          {locale === 'en' && !stale ? (
            <a className="action-button no-print" href="#share-budget">
              Share this budget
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
              {locale === 'en' ? (
                <p>
                  Anyone with the link can see and edit a copy of these amounts and group sizes.
                  Your comparison stays on this page.
                </p>
              ) : null}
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
function Airport() {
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
        setR(airportOptions(shared));
      }
    } catch {
      setError('These shared arrival conditions are invalid. Enter your own conditions below.');
    } finally {
      setReady(true);
    }
  }, []);
  const r =
    calculated && JSON.stringify(calculated.assumptions) === JSON.stringify(v)
      ? calculated
      : undefined;
  return (
    <>
      <CalculatorForm
        ready={ready}
        onSubmit={(e) => {
          e.preventDefault();
          try {
            setR(airportOptions(v));
            setError('');
            complete();
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        <Select
          name="terminal"
          label="Arrival terminal"
          value={v.terminal}
          set={(terminal) => setV({ ...v, terminal: terminal as 'T1' | 'T2' })}
          options={[
            ['T1', 'Incheon Terminal 1'],
            ['T2', 'Incheon Terminal 2'],
          ]}
        />
        <label className="field" htmlFor="ready">
          <span>Ready to leave terminal (Korea time)</span>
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
          label="Hotel area"
          value={v.area}
          set={(area) => setV({ ...v, area: area as AirportInput['area'] })}
          options={[
            ['central', 'Central Seoul / Seoul Station'],
            ['hongdae', 'Hongdae'],
            ['gangnam', 'Gangnam'],
            ['other', 'Another area — verify address'],
          ]}
        />
        <NumberField
          name="party"
          label="Travelers"
          value={v.people}
          set={(people) => setV({ ...v, people })}
          min={1}
          max={15}
        />
        <NumberField
          name="bags"
          label="Large bags"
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
          Step-free access or minimal changes matter
        </label>
        <p className="field-note">
          Use a time after immigration and baggage collection, not landing. No live departures or
          guaranteed accessibility.
        </p>
        <button className="button" type="submit">
          Find what to check first
        </button>
        {error ? <p role="alert">{error}</p> : null}
      </CalculatorForm>
      {r ? (
        <section className="tool-result" aria-live="polite">
          <p className="eyebrow">A decision shortlist</p>
          <p>
            {r.assumptions.terminal} · ready {r.assumptions.readyTime} Korea time ·{' '}
            {r.assumptions.people} travelers · {r.assumptions.bags} large bags
          </p>
          <h2>
            {r.overnight
              ? 'Start with a confirmed late-arrival fallback.'
              : 'Compare the whole trip to the hotel door.'}
          </h2>
          <div className="decision-options">
            {r.options.map((o, i) => (
              <div key={o.id}>
                <span className="eyebrow">Check {i + 1}</span>
                <h3>{o.title}</h3>
                <p>{o.fit}</p>
                <p>
                  <strong>Verify:</strong> {o.verify}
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
            title="My Incheon arrival shortlist"
            summary={`${r.assumptions.terminal} · ready ${r.assumptions.readyTime} Korea time · ${r.assumptions.people} travelers · ${r.assumptions.bags} large bags · ${r.assumptions.area} hotel area.`}
            url={airportShareUrl(r.assumptions)}
            facts={[
              r.options[0].title,
              'Verify the terminal timetable, final hotel connection, capacity and current fare. No live departure guarantee.',
            ]}
          />
        </section>
      ) : null}
      <aside className="source-box">
        <h2>Confirm with the operator</h2>
        <p>The last onward connection can be earlier than the airport train’s last departure.</p>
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
            AREX all-stop timetable: {v.terminal} ↗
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
            Seoul night buses: {v.terminal} ↗
          </a>
        </p>
        <p>
          <a
            href="https://airport.kr/ap_en/1502/subview.do"
            target="_blank"
            rel="noopener noreferrer"
          >
            Incheon Airport transport ↗
          </a>{' '}
          ·{' '}
          <a
            href="https://airport.kr/ap_en/1515/subview.do"
            target="_blank"
            rel="noopener noreferrer"
          >
            Official airport taxis ↗
          </a>
        </p>
        <p>
          Checked October 31, 2026. Confirm capacity, fares, tolls and nighttime conditions.{' '}
          <Link href="/blog/airport-limousine-bus-vs-arex-express-train">
            Compare the complete hotel journey
          </Link>
          .
        </p>
      </aside>
    </>
  );
}
const monthFormat = new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' });
const months = Array.from({ length: 12 }, (_, i): [string, string] => [
  String(i + 1),
  monthFormat.format(new Date(Date.UTC(2026, i, 1))),
]);

function Packing() {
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
      setStorageNote(
        'The shared checklist conditions are invalid. Your existing browser checklist is preserved.',
      );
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
      setStorageNote(
        'Opened shared conditions. Progress here is temporary; your saved checklist has not been replaced.',
      );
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
        setStorageNote('Reopened your checklist from this browser.');
      }
    } catch {
      setStorageBlocked(true);
      setStorageNote(
        'Your previous checklist could not be read and has been preserved. Changes on this page will not replace it.',
      );
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded || storageBlocked) return;
    try {
      localStorage.setItem('ke-checklist-v1', JSON.stringify({ version: 1, month, needs, done }));
      setStorageNote('Checklist progress saved in this browser.');
    } catch {
      setStorageNote(
        'This browser could not save the checklist. Keep a printed copy before leaving.',
      );
    }
  }, [loaded, storageBlocked, month, needs, done]);
  const r = preparationChecklist(month, needs);
  const publicNeeds = monthOnly ? { children: false, dietary: false, accessibility: false } : needs;
  const shareUrl = checklistShareUrl({ month, ...publicNeeds });
  const monthName = months[month - 1][1];
  return (
    <>
      <div className="tool-form">
        <Select
          name="month"
          label="Visit month"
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
            {key === 'children'
              ? 'Traveling with children'
              : key === 'dietary'
                ? 'Dietary requirements'
                : 'Accessibility planning'}
          </label>
        ))}
      </div>
      <p role="status">{storageNote}</p>
      <section className="tool-result">
        <p className="eyebrow">Adapted to your month</p>
        <h2>
          {done.filter((id) => r.items.some((i) => i.id === id)).length} of {r.items.length}{' '}
          complete
        </h2>
        <a className="action-button no-print" href={'#' + shareId}>
          Share a fresh checklist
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
        <p>
          Progress is saved in this browser when storage is available. Changing the month resets the
          checks. Print a copy for another device. Entry conditions depend on nationality, purpose
          and date.
        </p>
        <button className="action-button no-print" onClick={() => window.print()}>
          Print checklist / PDF
        </button>
        <p>
          <a href="https://www.visa.go.kr/" target="_blank" rel="noopener noreferrer">
            Korea Visa Portal ↗
          </a>{' '}
          ·{' '}
          <a href="https://www.weather.go.kr/eng/" target="_blank" rel="noopener noreferrer">
            Korea Meteorological Administration ↗
          </a>
        </p>
        <div id={shareId} tabIndex={-1} className="no-print scroll-mt-24">
          <p>Friends get a fresh {monthName} checklist. Your checkmarks stay private.</p>
          {Object.values(needs).some(Boolean) ? (
            <label className="check-field">
              <input
                type="checkbox"
                checked={monthOnly}
                onChange={(event) => setMonthOnly(event.target.checked)}
              />
              Share only the month and leave my selected travel needs out of the link and card
            </label>
          ) : null}
          <ToolResultShare
            key={shareUrl}
            slug="packing-checklist"
            title={`Korea packing checklist for ${monthName}`}
            summary={`${publicNeeds.children ? 'With children · ' : ''}${publicNeeds.dietary ? 'Dietary preparation · ' : ''}${publicNeeds.accessibility ? 'Accessibility preparation · ' : ''}Start with an unchecked list.`}
            url={shareUrl}
            facts={[
              r.items.find((i) => i.group === 'Seasonal packing')!.text,
              'Confirm passport-specific entry requirements and the actual trip-date forecast.',
            ]}
          />
        </div>
      </section>
    </>
  );
}
function Rain({ places, embedded = false }: { places: Place[]; embedded?: boolean }) {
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
      setShareError(
        'These shared weather-plan conditions are invalid. Choose your own area and interest.',
      );
    }
  }, []);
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
          label="Seoul base / preferred area"
          value={region}
          set={(v) => {
            setRegion(v as RainInput['region']);
            complete();
          }}
          options={[
            ['central', 'Jongno / palace area'],
            ['other', 'Elsewhere — comfortable making a transfer'],
          ]}
        />
        <Select
          name="rain-interest"
          label="Priority"
          value={interest}
          set={(v) => {
            setInterest(v as RainInput['interest']);
            complete();
          }}
          options={[
            ['museum', 'Museums & craft'],
            ['market', 'Market food — partly sheltered'],
          ]}
        />
      </div>
      {shareError ? <p role="status">{shareError}</p> : null}
      <section className="tool-result">
        <p className="eyebrow">One main anchor</p>
        <h2>
          {interest === 'museum'
            ? region === 'central'
              ? 'Craft museum + a nearby café'
              : 'National museum + a flexible indoor break'
            : 'Gwangjang Market + a short food stop'}
        </h2>
        <p>
          {interest === 'museum'
            ? 'Confirm opening days and exhibition reservations. Give the main museum a generous block, choose a nearby meal, and keep a second stop optional.'
            : 'Markets are not fully weatherproof. Check covered approaches, slippery surfaces and stall openings. Choose a museum during severe weather.'}
        </p>
        <ol>
          <li>Check weather advisories, hours and closures before leaving.</li>
          <li>Confirm the exact entrance and least exposed walk in a local map.</li>
          <li>Choose a nearby meal; avoid crossing the city for a second reservation.</li>
          <li>If conditions are unsafe, stay near your accommodation.</li>
        </ol>
        <p className="map-notice">
          A small checked Seoul collection, not live availability. Confirm accessibility and
          exhibition fees.
        </p>
      </section>
      <PlaceMap
        places={places.filter((p) => ids.includes(p.id))}
        id={embedded ? 'helper-weather-map' : 'places-and-map'}
      />
      <ToolResultShare
        slug="rainy-day"
        title="My Seoul rain-plan anchor"
        url={rainShareUrl({ region, interest })}
        summary={
          interest === 'market'
            ? 'Gwangjang Market, a partly sheltered food option.'
            : region === 'central'
              ? 'Craft Museum near Anguk, plus a nearby meal.'
              : 'National Museum in Yongsan, plus a nearby meal.'
        }
        facts={[
          'Check closures, reservations and the exact entrance before leaving.',
          'Indoor destinations still have outdoor approaches. Postpone sightseeing in unsafe weather.',
        ]}
      />
    </>
  );
}
export function ContextTravelTool({
  slug,
}: {
  slug: 'airport-transfer' | 'packing-checklist' | 'rainy-day';
}) {
  return (
    <ToolMeasurement key={slug} tool={slug}>
      {slug === 'airport-transfer' ? (
        <Airport />
      ) : slug === 'packing-checklist' ? (
        <Packing />
      ) : (
        <Rain places={contextPlaces as Place[]} embedded />
      )}
    </ToolMeasurement>
  );
}
export default function TravelTool({ slug, title, description, places, locale = 'en' }: Props) {
  const t = toolCopy(locale);
  return (
    <div className="wrap tool-page">
      <nav className="breadcrumbs" aria-label={t('breadcrumb')}>
        <Link href={locale === 'en' ? '/tools' : localePath(locale, '/') + '#tools'}>
          {t('travelTools')}
        </Link>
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
          <Airport />
        ) : slug === 'transit-pass' ? (
          <Pass locale={locale} />
        ) : slug === 'trip-budget' ? (
          <Budget locale={locale} />
        ) : slug === 'itinerary' ? (
          <ItineraryBoard locale={locale} />
        ) : slug === 'packing-checklist' ? (
          <Packing />
        ) : (
          <Rain places={places} />
        )}
      </ToolMeasurement>
      <aside className="tool-footnote">
        <p>{t('toolNote')}</p>
        <Link href="/editorial-policy" hrefLang={locale === 'en' ? undefined : 'en'}>
          {t('editorial')}
          {locale !== 'en' ? (
            <>
              {' '}
              <span lang="en">(English)</span>
            </>
          ) : null}
        </Link>
      </aside>
    </div>
  );
}
