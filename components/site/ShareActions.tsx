'use client';
import { useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { resultShareCopy } from '@/components/localized-tools/share-copy';
import { track } from '@/lib/analytics';
import Icon from './Icon';
interface Props {
  id: string;
  title: string;
  url: string;
  summary: string;
  facts: string[];
  checkedAt?: string;
  category: string;
  kind?: 'guide' | 'result';
  locale?: Locale;
}
const ink = '#133f9f';
const red = '#b6300b';
const night = '#132c50';
const paper = '#fffcef';
const sky = '#d8ebf8';

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const words = text.split(/\s+/).flatMap((word) => {
    if (ctx.measureText(word).width <= width) return [word];
    const chunks: string[] = [];
    let part = '';
    for (const character of word) {
      if (part && ctx.measureText(part + character).width > width) {
        chunks.push(part);
        part = '';
      }
      part += character;
    }
    if (part) chunks.push(part);
    return chunks;
  });
  let line = '';
  const rows: string[] = [];
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      rows.push(line);
      line = word;
    } else line = next;
  }
  if (line) rows.push(line);
  return rows;
}

function lines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number,
  lineHeight: number,
  maxLines: number,
  size: number,
  face: 'display' | 'bold' | 'body' = 'body',
  minimum = size,
) {
  let rows: string[];
  do {
    ctx.font = `${face === 'body' ? 400 : 700} ${size}px "${face === 'display' ? 'KE Manrope' : 'KE Sans'}", Arial, sans-serif`;
    rows = wrap(ctx, text, width);
    if (rows.length <= maxLines || size === minimum) break;
    size = Math.max(minimum, size - 2);
  } while (true);
  const visible = rows.slice(0, maxLines);
  if (rows.length > maxLines) {
    let last = visible[maxLines - 1];
    while (last && ctx.measureText(last + '…').width > width) last = last.slice(0, -1);
    visible[maxLines - 1] = last + '…';
  }
  for (const row of visible) {
    ctx.fillText(row, x, y);
    y += lineHeight;
  }
  return y;
}

function stationery(
  c: CanvasRenderingContext2D,
  stamp: HTMLImageElement,
  top: number,
  bottom: number,
) {
  const { width, height } = c.canvas;
  c.fillStyle = sky;
  c.fillRect(0, 0, width, height);
  c.save();
  c.translate(width / 2, height / 2);
  c.rotate(-0.035);
  c.fillStyle = '#f7f0da';
  c.fillRect(-481, top - height / 2, 962, bottom - top);
  c.restore();
  c.save();
  c.shadowColor = 'rgba(19, 44, 80, .19)';
  c.shadowBlur = 24;
  c.shadowOffsetY = 9;
  c.fillStyle = paper;
  c.fillRect(54, top, 972, bottom - top);
  c.restore();

  c.save();
  c.drawImage(stamp, 694, top - 24, 306, 211);
  c.restore();
}

export default function ShareActions(props: Props) {
  const t = resultShareCopy(props.locale ?? 'en');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const text = [
    props.title,
    props.summary,
    ...props.facts.slice(0, 2),
    props.checkedAt ? t('shareLongCheck', { date: props.checkedAt }) : '',
    props.url,
  ]
    .filter(Boolean)
    .join('\n');
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(t('shareCopied'));
      track('share_copy', { content_id: props.id });
    } catch {
      setStatus(t('shareCopyError'));
    }
  }
  async function share() {
    if (!navigator.share) {
      await copy();
      return;
    }
    try {
      await navigator.share({
        title: props.title,
        text: [
          props.summary,
          ...props.facts.slice(0, 2),
          props.checkedAt ? t('shareCheck', { date: props.checkedAt }) : '',
        ]
          .filter(Boolean)
          .join('\n'),
        url: props.url,
      });
      setStatus(t('shareHanded'));
      track('share_handoff', { content_id: props.id });
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setStatus(t('shareError'));
    }
  }
  async function download(story = false) {
    setBusy(true);
    try {
      const stamp = new Image();
      stamp.src = '/brand/postage.webp';
      const [{ toCanvas }, { shareCardUrl }] = await Promise.all([
        import('qrcode'),
        import('@/lib/share-card-url'),
        stamp.decode(),
        document.fonts.load('700 64px "KE Manrope"'),
        document.fonts.load('400 30px "KE Sans"'),
        document.fonts.load('700 26px "KE Sans"'),
      ]);
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = story ? 1920 : 1350;
      const c = canvas.getContext('2d');
      if (!c) throw new Error('Canvas unavailable');
      const top = story ? 148 : 54;
      const bottom = canvas.height - top;
      const footer = bottom - 320;
      stationery(c, stamp, top, bottom);
      c.fillStyle = ink;
      lines(c, t('shareBanner'), 98, top + 72, 570, 31, 2, 27, 'bold', 22);
      c.fillStyle = red;
      lines(c, props.category, 98, top + 150, 570, 30, 1, 26, 'bold', 21);
      c.fillStyle = ink;
      let y = lines(
        c,
        props.title,
        98,
        top + (story ? 270 : 230),
        884,
        story ? 78 : 65,
        story ? 4 : 3,
        story ? 65 : 54,
        'display',
        42,
      );
      c.fillStyle = night;
      y = lines(c, props.summary, 98, y + 12, 884, story ? 44 : 38, 3, story ? 33 : 29, 'body', 24);

      const facts = props.facts.slice(0, story ? 3 : 2);
      const space = footer - y - 10;
      const slot = Math.min(story ? 220 : 170, Math.floor(space / Math.max(1, facts.length)));
      y += Math.floor((space - slot * facts.length) / 2);
      for (const [index, fact] of facts.entries()) {
        const baseline = y + 42;
        c.fillStyle = '#bdcbe0';
        c.fillRect(98, y, 884, 2);
        c.fillStyle = red;
        lines(c, String(index + 1).padStart(2, '0'), 98, baseline, 56, 34, 1, 27, 'display');
        c.fillStyle = night;
        lines(c, fact, 164, baseline, 818, story ? 44 : 39, 3, story ? 33 : 30, 'body', 23);
        y += slot;
      }

      c.fillStyle = ink;
      c.fillRect(98, footer, 884, 3);
      const publicUrl = shareCardUrl(props.url);
      const qr = document.createElement('canvas');
      await toCanvas(qr, publicUrl, {
        errorCorrectionLevel: 'M',
        margin: 4,
        width: 256,
        color: { dark: night, light: '#ffffff' },
      });
      c.drawImage(qr, 726, footer + 32, 256, 256);
      c.fillStyle = night;
      if (props.checkedAt)
        lines(c, t('shareQrCheck', { date: props.checkedAt }), 98, footer + 62, 595, 30, 2, 23);
      lines(
        c,
        props.kind === 'result'
          ? t('shareQrScan')
          : 'Scan the QR for the full guide and official sources.',
        98,
        footer + 140,
        595,
        32,
        2,
        26,
        'bold',
      );
      c.fillStyle = ink;
      const readableUrl = new URL(publicUrl);
      lines(
        c,
        readableUrl.host + readableUrl.pathname,
        98,
        footer + 218,
        595,
        28,
        3,
        23,
        'body',
        19,
      );
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Image unavailable'))),
          'image/png',
        ),
      );
      const link = document.createElement('a');
      const objectUrl = URL.createObjectURL(blob);
      link.href = objectUrl;
      link.download = `korea-experience-${props.id.replace(/[^a-z0-9-]/gi, '-')}-${story ? 'story' : 'card'}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setStatus(t('shareDownloaded'));
      track('share_card_download', { content_id: props.id, format: story ? 'story' : 'feed' });
    } catch {
      setStatus(t('shareImageError'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="share-box no-print"
      aria-label={props.kind === 'result' ? t('shareResult') : 'Share this guide'}
    >
      <div>
        <p className="eyebrow">{t('shareEyebrow')}</p>
        <h2>{t('shareHeading')}</h2>
        <p>
          {props.kind === 'result'
            ? t('shareSummary')
            : 'Share a summary with the conditions and a link to the full guide.'}
        </p>
      </div>
      <div className="share-buttons">
        <button className="action-button" onClick={share}>
          <Icon name="share" />
          {t('shareAction')}
        </button>
        <button className="action-button" onClick={copy}>
          {t('shareCopy')}
        </button>
        <button className="action-button" disabled={busy} onClick={() => void download(false)}>
          {busy ? t('shareCreating') : t('shareDownload')}
        </button>
        <button className="action-button" disabled={busy} onClick={() => void download(true)}>
          {t('shareStory')}
        </button>
        <a
          className="action-button"
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(props.url)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            track('share_channel_click', { content_id: props.id, channel: 'facebook' })
          }
        >
          Facebook
        </a>
        <a
          className="action-button"
          href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(props.url)}&text=${encodeURIComponent(props.title)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('share_channel_click', { content_id: props.id, channel: 'x' })}
        >
          X
        </a>
        <a
          className="action-button"
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            track('share_channel_click', { content_id: props.id, channel: 'whatsapp' })
          }
        >
          WhatsApp
        </a>
        <a
          className="action-button"
          href={`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(props.url)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('share_channel_click', { content_id: props.id, channel: 'line' })}
        >
          LINE
        </a>
      </div>
      <p className="share-status" role="status">
        {status}
      </p>
      <a className="share-source-url" href={props.url}>
        {props.url}
      </a>
    </section>
  );
}
