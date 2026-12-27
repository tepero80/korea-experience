'use client';

import { useEffect, useRef, useState } from 'react';
import Icon from '@/components/site/Icon';
import { track } from '@/lib/analytics';
import { ANALYTICS_READY_EVENT } from '@/lib/analytics-policy';
import { castMember, crewFragment, groupSize, questions, readCrew, type Member } from '@/lib/debut';
import { DEBUT_PATH, debutLink } from '@/lib/debut-campaign';
import styles from './debut.module.css';

export default function Debut() {
  const [crew, setCrew] = useState<Member[]>([]);
  const [invalid, setInvalid] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);
  const [star, setStar] = useState<Member>();
  const heading = useRef<HTMLHeadingElement>(null);
  const currentInvite = useRef<string | null>('');
  const moveFocus = useRef(false);

  useEffect(() => {
    function open() {
      const hash = window.location.hash;
      // Using the skip link and then Back must preserve the current quiz or lineup.
      if (hash === '#main-content') return;
      const members = readCrew(hash);
      const invitation = members.length ? hash : hash.startsWith('#crew=') ? null : '';
      if (invitation === currentInvite.current) return;
      currentInvite.current = invitation;
      setCrew(members);
      setInvalid(invitation === null);
      setAnswers([]);
      setStar(undefined);
    }
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);

  useEffect(() => {
    if (!crew.length) return;
    const invitation = crewFragment(crew);
    function measureOpen() {
      if (currentInvite.current === invitation && track('debut_invite_open')) {
        window.removeEventListener(ANALYTICS_READY_EVENT, measureOpen);
      }
    }
    window.addEventListener(ANALYTICS_READY_EVENT, measureOpen);
    measureOpen();
    return () => window.removeEventListener(ANALYTICS_READY_EVENT, measureOpen);
  }, [crew]);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [answers, star]);

  function choose(index: number) {
    moveFocus.current = true;
    if (!answers.length) track('debut_start');
    const picks = [...answers, index];
    if (picks.length < questions.length) return setAnswers(picks);
    setStar(castMember(picks, crew));
    setAnswers([]);
    track('debut_complete');
    if (crew.length) track('debut_join');
  }

  function restart(fresh: boolean) {
    moveFocus.current = true;
    setAnswers([]);
    setStar(undefined);
    if (fresh) {
      setCrew([]);
      currentInvite.current = '';
      history.replaceState(history.state, '', location.pathname + location.search);
    }
  }

  if (star || crew.length === groupSize) {
    const members = star ? [...crew, star] : crew;
    const full = members.length === groupSize;
    const group = members[0].group;
    return (
      <>
        <link rel="stylesheet" href="/fonts/pretendard/pretendardvariable-dynamic-subset.css" />
        <div className={styles.reveal}>
          <p className={styles.kicker}>{star ? 'Your stage name' : 'Your group'}</p>
          <h2 ref={heading} tabIndex={-1} className={styles.name}>
            {star?.name ?? group}
          </h2>
          {star && (
            <p className={styles.profile}>
              <strong lang="ko">{star.hangul}</strong> <span>{star.role}</span>{' '}
              <span>{star.concept}</span>
            </p>
          )}
        </div>
        <div className={styles.group}>
          <strong>{star ? group : 'Members'}</strong>
          <span>
            {full ? 'Lineup complete' : members.length + ' of ' + groupSize + ' spots filled'}
          </span>
        </div>
        <ol className={styles.lineup} aria-label="Group lineup">
          {members.map((member, index) => (
            <li key={member.id}>
              <span aria-hidden="true">0{index + 1}</span>
              <b>
                {member.name}
                {member === star && <small> You</small>}
              </b>
              <span>{member.role}</span>
            </li>
          ))}
        </ol>
        <p className={styles.handoff}>
          {full
            ? 'Send the final lineup back to your group chat.'
            : 'Send this link to one friend. After they join, they can pass on the new link.'}
        </p>
        <ShareActions key={crewFragment(members)} members={members} />
        <div className={styles.restart}>
          {star && <button onClick={() => restart(false)}>Retake quiz</button>}
          {crew.length > 0 && <button onClick={() => restart(true)}>Start a new group</button>}
        </div>
      </>
    );
  }

  const step = answers.length;
  const question = questions[step];
  const inviter = crew.at(-1);
  return (
    <>
      <div className={styles.track}>
        <p className={styles.kicker}>
          Question 0{step + 1} / 0{questions.length}
        </p>
        <div className={styles.progress} aria-hidden="true">
          {questions.map((item, index) => (
            <i key={item.prompt} data-lit={index <= step} />
          ))}
        </div>
      </div>
      {inviter && (
        <p className={styles.invite}>
          {inviter.name} invited you to join {inviter.group}.
        </p>
      )}
      {!step && invalid && (
        <p className={styles.invite}>This invite didn’t work. Start a fresh lineup here.</p>
      )}
      <h2 className={styles.prompt} ref={heading} tabIndex={-1} key={step}>
        {question.prompt}
      </h2>
      <div
        className={styles.options}
        role="group"
        aria-label={`Question ${step + 1} of ${questions.length}`}
      >
        {question.options.map((text, index) => (
          <button key={text} onClick={() => choose(index)}>
            <span aria-hidden="true">{'ABCD'[index]}</span>
            {text}
            <Icon name="next" />
          </button>
        ))}
      </div>
      {inviter && (
        <div className={styles.restart}>
          <button onClick={() => restart(true)}>Start a new group</button>
        </div>
      )}
    </>
  );
}

function ShareActions({ members }: { members: Member[] }) {
  const [status, setStatus] = useState('');
  const [manualCopy, setManualCopy] = useState(false);
  const [saving, setSaving] = useState(false);
  const actions = useRef<HTMLDivElement>(null);
  const current = () =>
    actions.current?.isConnected && location.pathname.replace(/\/$/, '') === DEBUT_PATH;
  const link = debutLink('friend') + crewFragment(members);
  const full = members.length === groupSize;
  const group = members[0].group;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      if (!current()) return;
      setManualCopy(false);
      setStatus(full ? 'Lineup link copied.' : 'Invite link copied.');
      track('debut_copy');
    } catch {
      if (!current()) return;
      setManualCopy(true);
      setStatus('Select and copy the link below.');
    }
  }

  async function share() {
    try {
      await navigator.share({
        title: group + ' · K-pop debut',
        text: full ? 'Meet the members of ' + group + '!' : 'Debut with me in ' + group + '!',
        url: link,
      });
      if (!current()) return;
      setStatus('Shared.');
      track('debut_native');
    } catch (error) {
      if (!current() || (error instanceof Error && error.name === 'AbortError')) return;
      setStatus('Sharing is unavailable. Copy the link instead.');
    }
  }

  async function save() {
    setSaving(true);
    setStatus('Making your card…');
    try {
      const { debutCard } = await import('./card');
      if (!current()) return;
      const image = await debutCard(members, link);
      if (!current()) return;
      const anchor = document.createElement('a');
      anchor.href = URL.createObjectURL(image);
      anchor.download = group.toLowerCase() + '-debut.png';
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(anchor.href), 60_000);
      setStatus('Your card is ready. If it opens in a new tab, press and hold to save.');
      track('debut_card');
    } catch {
      if (current()) setStatus('Couldn’t make the card. You can still copy the link.');
    } finally {
      if (current()) setSaving(false);
    }
  }

  return (
    <>
      <div className={styles.actions} ref={actions}>
        <button onClick={copy}>{full ? 'Copy lineup link' : 'Copy invite link'}</button>
        <button onClick={save} disabled={saving}>
          Save card
        </button>
        {typeof navigator.share === 'function' && (
          <button onClick={share}>
            <Icon name="share" />
            Share
          </button>
        )}
      </div>
      <p className={styles.status} role="status">
        {status}
      </p>
      {manualCopy && (
        <input
          className={styles.link}
          aria-label="Group link"
          readOnly
          value={link}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </>
  );
}
