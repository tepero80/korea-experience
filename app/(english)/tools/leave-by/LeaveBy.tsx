'use client';

import { useEffect, useRef, useState } from 'react';
import Icon from '@/components/site/Icon';
import { useToolCompletion } from '@/components/site/ToolMeasurement';
import { track } from '@/lib/analytics';
import {
  calculateLeaveBy,
  exampleTrip,
  groupText,
  koreaDate,
  leaveByLabels,
  timingStatus,
  type LeaveError,
  type LeaveInput,
  type LeaveMode,
  type LeavePlan,
  type TimingStatus,
} from '@/lib/leave-by';
import styles from './leave-by.module.css';

function blank(mode: LeaveMode, date: string): LeaveInput {
  return { mode, date, time: '', terminal: '', lead: '', journey: '', spare: '' };
}

export default function LeaveBy() {
  const complete = useToolCompletion();
  const [ready, setReady] = useState(false);
  const [input, setInput] = useState(blank('flight', ''));
  const [error, setError] = useState<LeaveError>();
  const [result, setResult] = useState<{ plan: LeavePlan; example: boolean; revision: number }>();
  const [edited, setEdited] = useState(false);
  const flight = input.mode === 'flight';
  const answer = useRef<HTMLElement>(null);

  function edit(next: LeaveInput) {
    setInput(next);
    setError(undefined);
    setResult(undefined);
    if (result) setEdited(true);
  }

  useEffect(() => {
    function readMode(event?: HashChangeEvent) {
      if (event) {
        const previous = new URL(event.oldURL).hash;
        const current = new URL(event.newURL).hash;
        // Returning from the site's skip link should keep the traveler's entries.
        if (![previous, current].every((hash) => hash === '' || hash === '#last-ride')) return;
      }
      const mode = window.location.hash === '#last-ride' ? 'ride' : 'flight';
      setInput(blank(mode, koreaDate(Date.now())));
      setResult(undefined);
      setEdited(false);
      setError(undefined);
    }
    readMode();
    setReady(true);
    window.addEventListener('hashchange', readMode);
    return () => window.removeEventListener('hashchange', readMode);
  }, []);

  useEffect(() => {
    if (error) document.getElementById('leave-' + error.field)?.focus();
    if (result) {
      answer.current?.focus({ preventScroll: true });
      answer.current?.scrollIntoView({ block: 'start' });
    }
  }, [error, result]);

  function calculate(values: LeaveInput, demo: boolean) {
    const calculated = calculateLeaveBy(values);
    setEdited(false);
    if ('field' in calculated) {
      setError(calculated);
      setResult(undefined);
      return;
    }
    setInput(values);
    setError(undefined);
    setResult((last) => ({
      plan: calculated.plan,
      example: demo,
      revision: (last?.revision ?? 0) + 1,
    }));
    if (demo) track('leave_by_example');
    else complete();
  }

  function issue(first: keyof LeaveInput, second: keyof LeaveInput) {
    if (!error || (error.field !== first && error.field !== second)) return null;
    return (
      <p role="alert" id="leave-error" className={styles.warning}>
        {error.message}
      </p>
    );
  }

  function field(key: keyof LeaveInput) {
    return {
      id: 'leave-' + key,
      value: input[key],
      required: true,
      'aria-invalid': error?.field === key,
      'aria-describedby': error?.field === key ? 'leave-error' : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        edit({ ...input, [key]: e.currentTarget.value }),
    };
  }

  function duration(key: 'lead' | 'journey' | 'spare', label: string) {
    return (
      <div>
        <label htmlFor={'leave-' + key}>{label}</label>
        <div className={styles.minutes}>
          <input
            {...field(key)}
            type="number"
            inputMode="numeric"
            min={key === 'spare' ? 0 : 1}
            step={1}
            max={1440}
            aria-describedby={error?.field === key ? 'leave-error' : 'leave-units'}
          />
          <span aria-hidden="true">min</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.workspace}>
      <div className={styles.samples} aria-label="Worked examples" role="group">
        {(['flight', 'ride'] as const).map((mode) => {
          const title = mode === 'flight' ? 'Try flight example' : 'Try last ride example';
          return (
            <button
              type="button"
              key={mode}
              aria-label={title}
              aria-describedby={'sample-' + mode}
              disabled={!ready}
              onClick={() => calculate(exampleTrip(mode, koreaDate(Date.now() + 86_400_000)), true)}
            >
              <span id={'sample-' + mode}>
                {mode === 'flight' ? '21:00 flight' : '00:50 last ride'}
              </span>
              <strong>
                {title} <Icon name="next" width="17" height="17" />
              </strong>
            </button>
          );
        })}
      </div>

      <form
        className={styles.form}
        autoComplete="off"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          calculate(input, result?.example ?? false);
        }}
      >
        <fieldset disabled={!ready}>
          <legend className="sr-only">What are you catching?</legend>
          <div className={styles.modes}>
            {(['flight', 'ride'] as const).map((mode) => (
              <label key={mode}>
                <input
                  type="radio"
                  name="departure-mode"
                  value={mode}
                  checked={input.mode === mode}
                  onChange={() => edit(blank(mode, input.date))}
                />
                <span>{mode === 'flight' ? 'Incheon flight' : 'Last ride'}</span>
              </label>
            ))}
          </div>
          <p className={styles.hint}>
            {flight ? (
              <>
                Check the time and terminal on the{' '}
                <a href="https://www.airport.kr/ap_en/1395/subview.do">Incheon departures board</a>.
                Confirm bag drop and check-in deadlines with your airline.
              </>
            ) : (
              <>
                Enter the departure at <strong>your boarding stop</strong> for the last service that
                reaches your destination, including every transfer. After midnight, choose the next
                calendar day.
              </>
            )}
          </p>
          <div className={styles.row}>
            <div>
              <label htmlFor="leave-date">{flight ? 'Flight date' : 'Boarding date'}</label>
              <input {...field('date')} type="date" min="2000-01-01" max="2100-12-31" />
            </div>
            <div>
              <label htmlFor="leave-time">{flight ? 'Flight time' : 'At your stop'}</label>
              <input {...field('time')} type="time" step={60} />
            </div>
          </div>
          {issue('date', 'time')}
          {flight && (
            <div className={styles.row}>
              <div>
                <label htmlFor="leave-terminal">Terminal</label>
                <select {...field('terminal')}>
                  <option value="">Select</option>
                  <option value="T1">Terminal 1</option>
                  <option value="T2">Terminal 2</option>
                </select>
              </div>
              {duration('lead', 'Airport lead time')}
            </div>
          )}
          {issue('terminal', 'lead')}
          <p className={styles.hint} id="leave-units">
            Use whole minutes.{' '}
            {flight
              ? 'Airport lead time is how early you want to be inside your terminal. Include luggage pickup, waiting and transfers in the journey there.'
              : 'Allow for crowds, crossings and finding the right platform or bus stop.'}
          </p>
          <div className={styles.row}>
            {duration('journey', flight ? 'To the terminal' : 'To the stop')}
            {duration('spare', 'Spare time')}
          </div>
          {issue('journey', 'spare')}
          {edited && (
            <p role="status" className={styles.hint}>
              Your times changed. Calculate again to update the plan.
            </p>
          )}
          <button className={styles.primary} type="submit">
            Calculate leave time <Icon name="next" />
          </button>
        </fieldset>
        {!ready && (
          <div className={styles.fallback}>
            <p role="status">Loading calculator…</p>
            <p>
              <strong>Flight example in KST on January 1, 2027.</strong> From a 21:00 departure,
              subtract 180 minutes at the airport, 80 for the journey and 20 spare. Leave at 16:20
              that day.
            </p>
            <p>
              <strong>Last ride example in KST on January 1, 2027.</strong> If the last service that
              makes all your connections leaves your stop at 00:50, subtract 25 minutes to walk and
              10 spare. Leave at 00:15. For a 00:10 departure, leave at 23:35 on December 31, 2026.
            </p>
          </div>
        )}
      </form>

      {result ? (
        <section
          ref={answer}
          id="leave-result"
          tabIndex={-1}
          className={styles.paper}
          aria-labelledby="leave-heading"
        >
          <Result key={result.revision} plan={result.plan} example={result.example} />
        </section>
      ) : (
        <section className={styles.paper}>
          <div className={styles.postmark}>
            <p className={styles.kicker}>Seoul · KST</p>
            <h2>Count back</h2>
          </div>
          <p className={styles.intro}>
            {flight
              ? 'From your flight time, subtract time at the airport, the journey to your terminal and a little extra for delays.'
              : 'From the time the bus or train leaves your stop, subtract the walk there and a little extra for delays.'}
          </p>
          <p className={styles.fine}>
            This uses your estimates, without live schedules. You can copy the result for your group
            or keep a picture offline. Your times stay on this device until you share them.
          </p>
        </section>
      )}
    </div>
  );
}

function Result({ plan, example }: { plan: LeavePlan; example: boolean }) {
  const [status, setStatus] = useState<TimingStatus>(() => timingStatus(plan, Date.now()));
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const preview = useRef<HTMLDetailsElement>(null);
  const labels = leaveByLabels(plan, status);
  const [day, clock] = plan.leave.split(' ');
  const previous = day !== plan.departure.slice(0, 10);

  useEffect(() => {
    const timer = window.setInterval(() => setStatus(timingStatus(plan, Date.now())), 15_000);
    return () => window.clearInterval(timer);
  }, [plan]);

  async function copy() {
    try {
      const source = location.pathname;
      await navigator.clipboard.writeText(groupText(plan, example, timingStatus(plan, Date.now())));
      if (!preview.current || location.pathname !== source) return;
      track('share_copy', { content_id: 'leave-by' });
      setNotice('Copied. Paste the plan in your group chat.');
    } catch {
      if (preview.current) preview.current.open = true;
      setNotice('Copying was blocked. Select the group text below to copy it manually.');
    }
  }

  async function download() {
    setBusy(true);
    setNotice('Preparing your image…');
    try {
      const { postcard } = await import('./card');
      if (!preview.current) return;
      const blob = await postcard(plan, example, timingStatus(plan, Date.now()));
      if (!preview.current) return;
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = 'korea-experience-leave-by.png';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      track('share_card_download', { content_id: 'leave-by', format: 'feed' });
      setNotice('Download started. Check your downloads for the picture.');
    } catch {
      setNotice('Couldn’t make the image. Copy the text or take a screenshot instead.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className={styles.postmark}>
        <p className={styles.kicker}>
          {example && 'Example · '}
          {plan.terminal ? 'Incheon ' + plan.terminal : 'Last ride'}
        </p>
        <h2 id="leave-heading">
          Leave by <span id="leave-answer">{clock}</span>
        </h2>
      </div>
      <p className={styles.day}>
        {day} KST {previous && <strong>· Previous day</strong>}
      </p>
      {status !== 'upcoming' && (
        <p className={styles.warning} role="status">
          {labels.warning}{' '}
          {plan.terminal
            ? 'Check the date and call your airline before setting out.'
            : 'Check the next connection, a night bus or a taxi before leaving.'}
        </p>
      )}
      {plan.spare === 0 && (
        <p className={styles.warning}>No spare time. A short delay could make you late.</p>
      )}
      <dl className={styles.timeline}>
        <div>
          <dt>{labels.checkpoint}</dt>
          <dd>{plan.checkpoint} KST</dd>
        </div>
        <div>
          <dt>{labels.departure}</dt>
          <dd>{plan.departure} KST</dd>
        </div>
      </dl>
      <p className={styles.hint}>
        {labels.allowances}.{' '}
        {plan.terminal ? 'Confirm your terminal and bag drop.' : 'Recheck every transfer.'} No live
        schedule.
      </p>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={copy}>
          Copy group text
        </button>
        <button type="button" className={styles.secondary} disabled={busy} onClick={download}>
          Download PNG
        </button>
      </div>
      <p role="status" className={styles.feedback}>
        {notice}
      </p>
      <details ref={preview} className={styles.preview}>
        <summary>View group text</summary>
        <p>{groupText(plan, example, status)}</p>
      </details>
    </>
  );
}
