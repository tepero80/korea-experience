'use client';

import { useEffect, useRef, useState } from 'react';
import { EditionLink } from '@/components/localized/Edition';
import { DEBUT_PATH } from '@/lib/debut-campaign';
import { track } from '@/lib/analytics';
import { cultureCard, type CultureResult } from '@/lib/culture-card';

export default function CultureCard(props: CultureResult) {
  const card = cultureCard(props);
  return <Postcard key={card.slug + card.title + card.hangul + card.detail} card={card} />;
}

function Postcard({ card }: { card: ReturnType<typeof cultureCard> }) {
  const region = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [png, setPng] = useState<Blob | null>(null);
  const [failed, setFailed] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const [status, setStatus] = useState('');
  const filename = card.slug + '.png';
  const isName = card.slug === 'korean-name';

  useEffect(() => {
    let active = true;
    const target = canvas.current!;
    import('./postcard')
      .then(({ paintPostcard }) => (active ? paintPostcard(target, card, () => active) : null))
      .then((blob) => {
        if (active) setPng(blob);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [card]);

  function current() {
    return (
      region.current?.isConnected && location.pathname.replace(/\/$/, '') === '/tools/' + card.slug
    );
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(card.url);
      if (!current()) return;
      setManualCopy(false);
      setStatus('Invite link copied. Your friend can start fresh.');
      track('share_copy', { content_id: card.slug });
    } catch {
      if (!current()) return;
      setManualCopy(true);
      setStatus('Select the link below to copy it manually.');
    }
  }

  async function share() {
    if (!png) return;
    setStatus('');
    try {
      const file = new File([png], filename, { type: 'image/png' });
      const files = navigator.canShare?.({ files: [file] }) ? [file] : undefined;
      await navigator.share({
        title: card.label,
        text: card.title + ' · ' + card.hangul + '\n' + card.invitation,
        url: card.url,
        ...(files && { files }),
      });
      if (!current()) return;
      setStatus('Opened your device’s share menu.');
      track('share_handoff', { content_id: card.slug });
    } catch (error) {
      if (current() && (error as Error).name !== 'AbortError')
        setStatus('Could not share. Save the PNG or copy the invite link.');
    }
  }

  function download() {
    if (!png) return;
    try {
      const link = document.createElement('a');
      link.download = filename;
      link.href = URL.createObjectURL(png);
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      link.click();
      setStatus('PNG download started.');
      track('share_card_download', { content_id: card.slug, format: 'feed' });
    } catch {
      setStatus('Could not start the download. Copy the invite link instead.');
    }
  }

  return (
    <section
      ref={region}
      aria-label="Share your result"
      className="grid grid-cols-1 items-center gap-5 text-left text-gray-900 sm:grid-cols-2"
    >
      <link
        rel="stylesheet"
        href="/fonts/pretendard/pretendardvariable-dynamic-subset.css"
        precedence="default"
      />
      {!failed && (
        <div className="relative min-w-0">
          <canvas
            ref={canvas}
            role="img"
            aria-label={[card.label, card.hangul, card.title, card.detail, card.invitation].join(
              '. ',
            )}
            width={1080}
            height={1350}
            className="mx-auto h-auto w-full max-w-sm bg-amber-100 shadow-md"
          />
          {!png && (
            <span className="absolute inset-0 grid place-items-center">Preparing your card…</span>
          )}
        </div>
      )}
      <div className="space-y-3">
        <h3 className="text-2xl font-bold">
          {isName ? 'Your Korean business card' : 'Send a friend your result'}
        </h3>
        <p>
          Save your card or send an invite. The link and QR code let a friend try it from the start.
        </p>
        {failed && (
          <p role="alert">The image could not load. You can still invite a friend by link.</p>
        )}
        {png && typeof navigator.share === 'function' && (
          <button
            type="button"
            onClick={share}
            className="w-full rounded-lg bg-amber-600 px-4 py-3 font-bold text-white"
          >
            Share result
          </button>
        )}
        {!failed && (
          <button
            type="button"
            disabled={!png}
            onClick={download}
            className="w-full rounded-lg border-2 border-amber-600 bg-white px-4 py-3 font-bold text-amber-700 disabled:opacity-60"
          >
            Download PNG
          </button>
        )}
        <button
          type="button"
          onClick={copy}
          className="w-full rounded-lg bg-amber-100 px-4 py-3 font-bold text-amber-700"
        >
          Copy invite link
        </button>
        <p role="status" className="text-sm">
          {status}
        </p>
        {manualCopy && (
          <input
            readOnly
            aria-label="Invite link"
            value={card.url}
            onFocus={(e) => e.target.select()}
            className="w-full rounded border p-2"
          />
        )}
        <EditionLink
          href={DEBUT_PATH}
          className="inline-flex min-h-11 items-center font-bold text-amber-700 underline"
        >
          Try the K-pop stage name quiz →
        </EditionLink>
      </div>
    </section>
  );
}
