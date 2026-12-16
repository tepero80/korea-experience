'use client';
import { accountPath, localePath, type Locale } from '@/lib/i18n';
import { toolCopy } from '@/components/localized-tools/copy';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { googleMapsSearch } from '@/lib/google-maps';
import {
  ITINERARY_KEY,
  accountPlanData,
  dateForDay,
  emptyPlan,
  normalizePlan,
  publicPlanData,
  readLocalPlan,
  timingWarnings,
  writeLocalPlan,
  type ItineraryPlan,
  type ItineraryStop,
  type SharePlanOptions,
} from '@/lib/itinerary';
import community from '@/data/community-config.json';
import { useToolCompletion } from './ToolMeasurement';

const blankStop = () =>
  ({
    id: '',
    day: 1,
    time: '10:00',
    place: '',
    address: '',
    note: '',
    durationMinutes: 60,
    travelBufferMinutes: 30,
  }) as ItineraryStop;
const accountId = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{10,100}$/.test(v);
function download(data: string, name: string) {
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function api(path: string, method = 'GET', data?: unknown) {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  let value;
  try {
    value = await response.json();
  } catch {
    throw Error('The account service is unavailable. Your browser plan is still here.');
  }
  if (!response.ok)
    throw Object.assign(
      Error(
        typeof value.error === 'string'
          ? value.error
          : 'The account request failed. Your browser plan is still here.',
      ),
      { status: response.status },
    );
  return value;
}
function accountErrorMessage(locale: Locale, error: Error & { status?: number }) {
  if (locale === 'en') return error.message;
  return toolCopy(locale)(error.status === 401 ? 'accountSignInRequired' : 'accountRequestError');
}

function PublicPreview({ plan, locale }: { plan: ItineraryPlan; locale: Locale }) {
  const t = toolCopy(locale);
  return (
    <div className="public-plan-preview">
      <p>
        {plan.startDate ? t('accountStarts', { date: plan.startDate }) : ''}
        {t('boardKorea')}
      </p>
      {plan.notes ? <p className="preserve-lines">{plan.notes}</p> : null}
      <ol>
        {plan.items.map((s) => (
          <li key={s.id}>
            <strong>
              {t('boardDayNumber', { day: s.day })}
              {s.time ? ` · ${s.time}` : ''} · {s.place}
            </strong>
            {s.address ? <p>{s.address}</p> : null}
            {s.note ? <p className="preserve-lines">{s.note}</p> : null}
            <p>
              {s.durationMinutes === null
                ? t('boardVisitUnset')
                : t('boardVisitMinutes', { count: s.durationMinutes })}{' '}
              ·{' '}
              {s.travelBufferMinutes === null
                ? t('boardBufferUnset')
                : t('boardBufferMinutes', { count: s.travelBufferMinutes })}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
export default function ItineraryBoard({ locale = 'en' }: { locale?: Locale } = {}) {
  const t = toolCopy(locale);
  const complete = useToolCompletion();
  const [plan, setPlan] = useState<ItineraryPlan>(emptyPlan),
    [loaded, setLoaded] = useState(false),
    [blocked, setBlocked] = useState(false),
    [message, setMessage] = useState(''),
    [title, setTitle] = useState(() => t('boardDefaultTitle')),
    [stop, setStop] = useState<ItineraryStop>(blankStop),
    [editing, setEditing] = useState<string | null>(null),
    [remoteId, setRemoteId] = useState<string | null>(null),
    [removedStop, setRemovedStop] = useState<{ item: ItineraryStop; index: number } | null>(null),
    [busy, setBusy] = useState(false),
    [needsLogin, setNeedsLogin] = useState(false),
    [shareUrl, setShareUrl] = useState(''),
    [candidate, setCandidate] = useState<{ id: string; title: string; plan: ItineraryPlan } | null>(
      null,
    );
  const [shareOptions, setShareOptions] = useState<SharePlanOptions>({
    includeNotes: false,
    includeAddresses: false,
    includeDates: false,
  });
  const file = useRef<HTMLInputElement>(null);
  const review = useRef<HTMLDetailsElement>(null);
  function rememberAccount(id: string) {
    setRemoteId(id);
    try {
      localStorage.setItem('ke-itinerary-account-v1', JSON.stringify({ version: 1, id }));
    } catch {}
  }
  function save(next: ItineraryPlan) {
    const valid = normalizePlan(next);
    setPlan(valid);
    setShareUrl('');
    try {
      writeLocalPlan(localStorage, valid);
      setMessage(t('boardSaved'));
    } catch (e) {
      setMessage(
        locale === 'en' ? (e as Error).message + ' ' + t('boardPageOnly') : t('boardPageOnly'),
      );
    }
  }
  useEffect(() => {
    let alive = true;
    let local = emptyPlan();
    try {
      local = readLocalPlan(localStorage);
      setPlan(local);
    } catch (e) {
      setBlocked(true);
      setMessage(
        locale === 'en'
          ? (e as Error).message + ' ' + toolCopy(locale)('boardPreserved')
          : toolCopy(locale)('boardPreserved'),
      );
    }
    try {
      const meta = JSON.parse(localStorage.getItem('ke-itinerary-account-v1') || 'null');
      if (meta?.version === 1 && accountId(meta.id)) setRemoteId(meta.id);
      const savedTitle = JSON.parse(localStorage.getItem('ke-itinerary-title-v1') || 'null');
      if (
        savedTitle?.version === 1 &&
        typeof savedTitle.title === 'string' &&
        savedTitle.title.length <= 100
      )
        setTitle(savedTitle.title);
    } catch {
      /* Optional metadata must not block recovery of a valid board. */
    }
    setLoaded(true);
    let id: string | null = null;
    const fragment = location.hash.match(/^#account-plan=([\w-]{10,100})$/);
    try {
      if (fragment) {
        id = fragment[1];
        localStorage.setItem(
          'ke-itinerary-open-account-v1',
          JSON.stringify({ id, expires: Date.now() + 3600000 }),
        );
        history.replaceState(null, '', location.pathname);
      } else {
        const pending = JSON.parse(localStorage.getItem('ke-itinerary-open-account-v1') || 'null');
        if (pending?.expires > Date.now() && accountId(pending.id)) id = pending.id;
      }
    } catch {
      if (fragment) id = fragment[1];
    }
    if (id)
      void api('/api/plans/' + encodeURIComponent(id))
        .then((value) => {
          const opened = normalizePlan(
            typeof value.data === 'string' ? JSON.parse(value.data) : value.data,
          );
          if (!alive) return;
          setCandidate({ id: value.id, title: value.title, plan: opened });
          setMessage(toolCopy(locale)('accountPlanReady'));
        })
        .catch((e) => {
          if (alive) {
            setMessage(accountErrorMessage(locale, e));
            if (e.status === 401) setNeedsLogin(true);
          }
        });
    return () => {
      alive = false;
    };
  }, [locale]);
  useEffect(() => {
    if (loaded && !blocked)
      try {
        localStorage.setItem('ke-itinerary-title-v1', JSON.stringify({ version: 1, title }));
      } catch {}
  }, [title, loaded, blocked]);
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      if (!editing && plan.items.length >= 150) throw Error(t('boardLimit'));
      const next = {
        ...stop,
        id: editing || crypto.randomUUID(),
        place: stop.place.trim(),
        address: stop.address.trim(),
        note: stop.note.trim(),
      };
      save({
        ...plan,
        items: editing
          ? plan.items.map((s) => (s.id === editing ? next : s))
          : [...plan.items, next],
      });
      setEditing(null);
      setStop({ ...blankStop(), day: next.day, time: '' });
      complete();
    } catch (e) {
      setMessage(
        locale === 'en' || (e as Error).message === t('boardLimit')
          ? (e as Error).message
          : t('boardInputError'),
      );
    }
  }
  function move(id: string, direction: -1 | 1) {
    const index = plan.items.findIndex((s) => s.id === id),
      item = plan.items[index];
    const group = plan.items.map((s, i) => ({ s, i })).filter((v) => v.s.day === item.day);
    const other = group[group.findIndex((v) => v.i === index) + direction];
    if (!other) return;
    const items = [...plan.items];
    [items[index], items[other.i]] = [items[other.i], items[index]];
    save({ ...plan, items });
  }
  async function saveAccount() {
    const data = accountPlanData(plan);
    const value = await api(
      remoteId ? '/api/plans/' + encodeURIComponent(remoteId) : '/api/plans',
      remoteId ? 'PUT' : 'POST',
      { title: title.trim(), data },
    );
    const id = remoteId || value.id;
    if (!accountId(id)) throw Error('The saved plan did not return a valid reference.');
    rememberAccount(id);
    setNeedsLogin(false);
    return { id, data };
  }
  async function action(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setMessage(accountErrorMessage(locale, e as Error & { status?: number }));
      if ((e as { status?: number }).status === 401) setNeedsLogin(true);
    } finally {
      setBusy(false);
    }
  }
  const warnings = timingWarnings(plan, (from, to) =>
      t('boardOverlap', { place: `${from} → ${to}` }),
    ),
    days = [...new Set(plan.items.map((s) => s.day))].sort((a, b) => a - b),
    preview = publicPlanData(plan, shareOptions);
  return (
    <>
      <aside className="answer-box">
        <strong>{t('boardPrivate')}</strong>
        <p>{t('boardIntro')}</p>
        {locale === 'en' && community.enabled && !blocked && (plan.items.length || plan.notes) ? (
          <button
            type="button"
            className="action-button no-print mt-3"
            onClick={() => {
              if (!review.current) return;
              review.current.open = true;
              review.current.querySelector('summary')?.focus();
              review.current.scrollIntoView({ block: 'start' });
            }}
          >
            Preview before sharing
          </button>
        ) : null}
      </aside>
      <p role="status" className="planner-status">
        {message}
      </p>
      {blocked ? (
        <aside className="source-box">
          <h2>{t('boardRecovery')}</h2>
          <p>{t('boardRecoveryNote')}</p>
          <button
            className="action-button"
            onClick={() =>
              download(
                localStorage.getItem(ITINERARY_KEY) ||
                  localStorage.getItem('ke-itinerary-v1') ||
                  'null',
                'korea-trip-recovery.json',
              )
            }
          >
            {t('boardRecoveryDownload')}
          </button>
        </aside>
      ) : null}
      {candidate ? (
        <aside className="source-box">
          <h2>{t('accountCandidate', { title: candidate.title })}</h2>
          <p>{t('accountCandidateNote')}</p>
          <button
            className="action-button"
            onClick={() =>
              download(JSON.stringify(plan, null, 2), 'korea-current-board-private.json')
            }
          >
            {t('accountBackUp')}
          </button>{' '}
          <button
            disabled={blocked}
            className="button"
            onClick={() => {
              save(candidate.plan);
              setRemovedStop(null);
              setTitle(candidate.title);
              rememberAccount(candidate.id);
              setCandidate(null);
              try {
                localStorage.removeItem('ke-itinerary-open-account-v1');
              } catch {}
            }}
          >
            {t('accountOpenPlan')}
          </button>{' '}
          <button
            className="action-button"
            onClick={() => {
              setCandidate(null);
              try {
                localStorage.removeItem('ke-itinerary-open-account-v1');
              } catch {}
            }}
          >
            {t('accountKeepBoard')}
          </button>
        </aside>
      ) : null}
      <fieldset disabled={!loaded || blocked} className="planner-fields">
        <legend className="sr-only">{t('boardEdit')}</legend>
        <div className="tool-form">
          <label className="field">
            {t('boardTitle')}
            <input
              value={title}
              maxLength={100}
              onChange={(e) => {
                setTitle(e.target.value);
                setShareUrl('');
                try {
                  localStorage.setItem(
                    'ke-itinerary-title-v1',
                    JSON.stringify({ version: 1, title: e.target.value }),
                  );
                } catch {
                  setMessage(t('boardTitleError'));
                }
              }}
            />
          </label>
          <label className="field">
            {t('boardStart')}
            <input
              type="date"
              min="2000-01-01"
              max="2100-12-31"
              value={plan.startDate || ''}
              onInput={(e) => {
                try {
                  save({ ...plan, startDate: e.currentTarget.value || null });
                } catch (error) {
                  setMessage(locale === 'en' ? (error as Error).message : t('boardInputError'));
                }
              }}
            />
          </label>
        </div>
        <form className="tool-form stop-editor" onSubmit={submit} id="stop-editor">
          <h2 className="field-wide">{editing ? t('boardEditStop') : t('boardAddNext')}</h2>
          <label className="field">
            {t('boardDay')}
            <input
              type="number"
              min={1}
              max={90}
              required
              value={Number.isNaN(stop.day) ? '' : stop.day}
              onChange={(e) => setStop({ ...stop, day: e.target.valueAsNumber })}
            />
          </label>
          <label className="field">
            {t('boardArrival')}
            <input
              type="time"
              value={stop.time}
              onInput={(e) => {
                const time = e.currentTarget.value;
                setStop((current) => ({ ...current, time }));
              }}
            />
          </label>
          <label className="field">
            {t('boardPlace')}
            <input
              required
              maxLength={120}
              value={stop.place}
              onChange={(e) => setStop({ ...stop, place: e.target.value })}
            />
          </label>
          <label className="field">
            {t('boardAddress')}
            <input
              maxLength={250}
              value={stop.address}
              onChange={(e) => setStop({ ...stop, address: e.target.value })}
            />
          </label>
          <label className="field">
            {t('boardVisit')}
            <input
              type="number"
              min={0}
              max={1440}
              value={stop.durationMinutes ?? ''}
              placeholder={t('boardUnset')}
              onChange={(e) =>
                setStop({
                  ...stop,
                  durationMinutes: e.target.value === '' ? null : e.target.valueAsNumber,
                })
              }
            />
          </label>
          <label className="field">
            {t('boardBuffer')}
            <input
              type="number"
              min={0}
              max={1440}
              value={stop.travelBufferMinutes ?? ''}
              placeholder={t('boardUnset')}
              onChange={(e) =>
                setStop({
                  ...stop,
                  travelBufferMinutes: e.target.value === '' ? null : e.target.valueAsNumber,
                })
              }
            />
          </label>
          <label className="field field-wide">
            {t('boardReminder')}
            <textarea
              value={stop.note}
              maxLength={1000}
              rows={2}
              onChange={(e) => setStop({ ...stop, note: e.target.value })}
            />
          </label>
          <p className="field-note">{t('boardEditorNote')}</p>
          <div className="button-row field-wide">
            <button className="button" type="submit">
              {editing ? t('boardSaveEdit') : t('boardSave')}
            </button>
            {editing ? (
              <button
                type="button"
                className="action-button"
                onClick={() => {
                  setEditing(null);
                  setStop(blankStop());
                }}
              >
                {t('boardCancel')}
              </button>
            ) : null}
          </div>
        </form>
        <section className="tool-result" aria-labelledby="board-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{t('boardOrder')}</p>
              <h2 id="board-title">{t('boardHeading')}</h2>
            </div>
            <div className="button-row no-print">
              <button className="action-button" onClick={() => window.print()}>
                {t('print')}
              </button>
              <button
                className="action-button"
                onClick={() =>
                  download(JSON.stringify(plan, null, 2), 'korea-trip-plan-private.json')
                }
              >
                {t('boardDownload')}
              </button>
              <button className="action-button" onClick={() => file.current?.click()}>
                {t('boardImport')}
              </button>
            </div>
          </div>
          <input
            ref={file}
            className="sr-only"
            aria-label={t('boardImportFile')}
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const selected = e.target.files?.[0];
              if (!selected) return;
              try {
                if (selected.size > 250000) throw Error('Choose a trip JSON file under 250 KB.');
                const imported = normalizePlan(JSON.parse(await selected.text()));
                if (!confirm(t('boardImportConfirm', { count: imported.items.length }))) return;
                save(imported);
                setRemovedStop(null);
                setRemoteId(null);
                try {
                  localStorage.removeItem('ke-itinerary-account-v1');
                } catch {}
                setEditing(null);
              } catch (error) {
                setMessage(locale === 'en' ? (error as Error).message : t('boardImportError'));
              } finally {
                e.target.value = '';
              }
            }}
          />
          {!plan.items.length ? <p>{t('boardNoStops')}</p> : null}
          {days.map((day) => (
            <section className="trip-day" key={day}>
              <h3>
                {t('boardDayNumber', { day })}
                {dateForDay(plan.startDate, day) ? ` · ${dateForDay(plan.startDate, day)}` : ''}
              </h3>
              <ol className="itinerary-list">
                {plan.items
                  .filter((s) => s.day === day)
                  .map((s, index, array) => (
                    <li key={s.id}>
                      <p className="eyebrow">
                        {s.time || t('boardArrivalUnset')} · {t('boardKorea')}
                      </p>
                      <h4>{s.place}</h4>
                      {s.address ? <p lang="ko">{s.address}</p> : null}
                      <p>
                        {s.durationMinutes === null
                          ? t('boardVisitUnset')
                          : t('boardVisitMinutes', { count: s.durationMinutes })}{' '}
                        ·{' '}
                        {s.travelBufferMinutes === null
                          ? t('boardBufferUnset')
                          : t('boardBufferMinutes', { count: s.travelBufferMinutes })}
                      </p>
                      {s.note ? <p className="preserve-lines">{s.note}</p> : null}
                      <div className="button-row no-print">
                        <a
                          target="_blank"
                          rel="noopener noreferrer"
                          href={`https://map.naver.com/p/search/${encodeURIComponent(s.address || s.place)}`}
                        >
                          {t('boardRoute')}
                        </a>
                        <a
                          href={googleMapsSearch(s.address || s.place)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={t('boardGoogle', { place: s.place })}
                        >
                          Google Maps <span aria-hidden="true">↗</span>
                        </a>
                        <button
                          className="action-button"
                          onClick={() => {
                            setStop({ ...s });
                            setEditing(s.id);
                            document
                              .querySelector<HTMLInputElement>('#stop-editor input')
                              ?.focus({ preventScroll: true });
                            document.getElementById('stop-editor')?.scrollIntoView({
                              block: 'start',
                              behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
                                .matches
                                ? 'auto'
                                : 'smooth',
                            });
                          }}
                        >
                          {t('boardEditAction')} <span className="sr-only">{s.place}</span>
                        </button>
                        <button
                          className="action-button"
                          disabled={index === 0}
                          aria-label={t('boardMoveEarlier', { place: s.place })}
                          onClick={() => move(s.id, -1)}
                        >
                          {t('boardEarlier')}
                        </button>
                        <button
                          className="action-button"
                          disabled={index === array.length - 1}
                          aria-label={t('boardMoveLater', { place: s.place })}
                          onClick={() => move(s.id, 1)}
                        >
                          {t('boardLater')}
                        </button>
                        <button
                          className="action-button"
                          onClick={() => {
                            setRemovedStop({
                              item: s,
                              index: plan.items.findIndex((x) => x.id === s.id),
                            });
                            save({ ...plan, items: plan.items.filter((x) => x.id !== s.id) });
                            if (editing === s.id) {
                              setEditing(null);
                              setStop(blankStop());
                            }
                          }}
                        >
                          {t('boardRemove')} <span className="sr-only">{s.place}</span>
                        </button>
                      </div>
                    </li>
                  ))}
              </ol>
            </section>
          ))}
          {removedStop ? (
            <aside className="stop-removal no-print" aria-label={t('boardRecentlyRemoved')}>
              <p role="status">{t('boardRemoved', { place: removedStop.item.place })}</p>
              <button
                className="action-button"
                disabled={plan.items.length >= 150}
                onClick={() => {
                  const items = plan.items.filter((item) => item.id !== removedStop.item.id);
                  items.splice(Math.min(removedStop.index, items.length), 0, removedStop.item);
                  save({ ...plan, items });
                  setRemovedStop(null);
                }}
              >
                {t('boardUndo')}
              </button>
            </aside>
          ) : null}
          {warnings.length ? (
            <aside className="calculation-stale">
              <h3>{t('boardWarnings')}</h3>
              <ul>
                {warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </aside>
          ) : null}
          <p className="map-notice">{t('boardRouteNote')}</p>
          <details>
            <summary>{t('boardPrivateNotes')}</summary>
            <label className="field">
              {t('boardGeneral')}
              <textarea
                rows={4}
                maxLength={10000}
                value={plan.notes}
                onChange={(e) => save({ ...plan, notes: e.target.value })}
              />
            </label>
            <p>{t('boardSafety')}</p>
          </details>
        </section>
        {community.enabled ? (
          <section className="tool-result no-print">
            <h2>{t('accountSaveHeading')}</h2>
            <p>
              {remoteId ? t('accountUpdateNote') : t('accountSaveNote')} {t('accountIndependent')}
            </p>
            <div className="button-row">
              <button
                className="button"
                disabled={busy || !title.trim()}
                onClick={() =>
                  action(async () => {
                    await saveAccount();
                    setMessage(t('accountSaved'));
                  })
                }
              >
                {busy ? t('accountWorking') : remoteId ? t('accountUpdate') : t('accountSave')}
              </button>
              <a href={accountPath(locale)} hrefLang={locale === 'en' ? undefined : 'en'}>
                {t('accountOpen')}
              </a>
              {remoteId ? (
                <button
                  className="action-button"
                  disabled={busy}
                  onClick={() => {
                    setRemoteId(null);
                    try {
                      localStorage.removeItem('ke-itinerary-account-v1');
                    } catch {}
                    setMessage(t('accountNextCopy'));
                  }}
                >
                  {t('accountSaveSeparate')}
                </button>
              ) : null}
            </div>
            {needsLogin ? (
              <p>
                <a
                  href={
                    '/community/account?returnTo=' +
                    encodeURIComponent(localePath(locale, '/tools/itinerary'))
                  }
                  hrefLang={locale === 'en' ? undefined : 'en'}
                >
                  {t('accountSignIn')}
                </a>
                {locale === 'en' ? '. ' : ' '}
                {t('accountLocalStays')}
              </p>
            ) : null}
            <details className="share-plan-review scroll-mt-24" ref={review}>
              <summary>{t('accountReview')}</summary>
              <p>{t('accountReviewNote')}</p>
              <div className="share-options">
                {(
                  [
                    ['includeNotes', t('accountIncludeNotes')],
                    ['includeAddresses', t('accountIncludeAddresses')],
                    ['includeDates', t('accountIncludeDates')],
                  ] as const
                ).map(([key, label]) => (
                  <label className="check-field" key={key}>
                    <input
                      type="checkbox"
                      checked={shareOptions[key]}
                      onChange={(e) => {
                        setShareOptions({ ...shareOptions, [key]: e.target.checked });
                        setShareUrl('');
                      }}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <h3>{t('accountWillSee', { title })}</h3>
              <PublicPreview plan={preview} locale={locale} />
              <p>{t('accountReviewPrivacy')}</p>
              <button
                className="button"
                disabled={busy || !title.trim() || (!preview.items.length && !preview.notes)}
                onClick={() =>
                  action(async () => {
                    const saved = await saveAccount();
                    const response = await api('/api/plans/' + saved.id + '/share', 'POST', {
                      ...shareOptions,
                      expectedTitle: title.trim(),
                      expectedData: JSON.stringify(saved.data),
                    });
                    setShareUrl(response.url);
                    setMessage(t('accountPublicCreated'));
                  })
                }
              >
                {t('accountCreatePublic')}
              </button>
              {shareUrl ? (
                <p>
                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    hrefLang={locale === 'en' ? undefined : 'en'}
                  >
                    {t('accountOpenSnapshot')}
                  </a>{' '}
                  <button
                    className="action-button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(shareUrl);
                        setMessage(t('accountPublicCopied'));
                      } catch {
                        setMessage(t('accountCopyFail'));
                      }
                    }}
                  >
                    {t('accountCopyPublic')}
                  </button>
                </p>
              ) : null}
              {remoteId ? (
                <p>
                  <button
                    className="action-button"
                    disabled={busy}
                    onClick={() =>
                      action(async () => {
                        await api('/api/plans/' + remoteId + '/share', 'DELETE', {});
                        setShareUrl('');
                        setMessage(t('accountRevoked'));
                      })
                    }
                  >
                    {t('accountRevoke')}
                  </button>
                </p>
              ) : null}
            </details>
          </section>
        ) : null}
      </fieldset>
    </>
  );
}
