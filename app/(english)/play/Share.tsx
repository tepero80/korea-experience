'use client';
import { useRef, useState } from 'react';
import { track } from '@/lib/analytics';
import { playLink } from '@/lib/play/campaign';
import { words, type Language } from '@/lib/play/words';
import css from './deck.module.css';

export default function Share({
  id,
  profile,
  locale,
  label,
  result,
  style,
  title,
  color,
}: {
  id: string;
  profile: number;
  locale: Language;
  label: string;
  result: string;
  style: string;
  title: string;
  color: string;
}) {
  const dictionary = words[locale];
  const [notice, setNotice] = useState('');
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = () => ref.current?.isConnected && location.pathname.replace(/\/$/, '') === '/play';
  const invite = (format: 'card' | 'link') =>
    playLink(id, 'friend', format) +
    (locale === 'en' ? '' : '&edition=' + locale) +
    '#match=' +
    id +
    '.' +
    profile;
  async function perform(action: 'share' | 'copy' | 'card') {
    if (busy) return;
    setNotice('');
    setBusy(true);
    setManual(false);
    try {
      if (action === 'copy') await navigator.clipboard.writeText(invite('link'));
      if (action === 'share')
        await navigator.share({
          title: 'Play Korea · ' + title,
          text: dictionary.join,
          url: invite('link'),
        });
      if (action === 'card') {
        const { makeCard } = await import('./make-card');
        if (!active()) return;
        const blob = await makeCard({
          link: invite('card'),
          title,
          label,
          result,
          style,
          invitation: dictionary.qr,
          code: id,
          color,
        });
        if (!active()) return;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'play-korea-' + id + '.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      }
      if (!active()) return;
      track('play_' + action, { content_id: id });
      setNotice(
        action === 'share'
          ? dictionary.shared
          : action === 'copy'
            ? dictionary.copied
            : dictionary.saved,
      );
    } catch (err) {
      if (!active() || (err instanceof Error && err.name === 'AbortError')) return;
      setManual(true);
      setNotice(dictionary.manual);
    } finally {
      if (active()) setBusy(false);
    }
  }
  return (
    <div ref={ref}>
      <p>{dictionary.together}</p>
      <div className={css.actions}>
        <button disabled={busy} onClick={() => perform('copy')}>
          {dictionary.copy}
        </button>
        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
          <button disabled={busy} onClick={() => perform('share')}>
            {dictionary.share}
          </button>
        )}
        <button disabled={busy} onClick={() => perform('card')}>
          {dictionary.save}
        </button>
      </div>
      <p role="status" className={css.status}>
        {notice}
      </p>
      {manual && (
        <input
          aria-label={dictionary.copy}
          readOnly
          onFocus={(e) => e.target.select()}
          value={invite('link')}
        />
      )}
    </div>
  );
}
