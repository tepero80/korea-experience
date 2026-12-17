'use client';
import { useState } from 'react';
import { LANGUAGES, type Locale } from '@/lib/i18n';
import { useEdition } from '@/components/localized/Edition';
import { readingCopy } from '@/data/localization/reading';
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

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, address = false) {
  if (address) {
    if (ctx.measureText(text).width <= width) return [text];
    const boundary = text.lastIndexOf('/') + 1;
    const prefix = text.slice(0, boundary);
    const slug = text.slice(boundary);
    if (ctx.measureText(prefix).width <= width && ctx.measureText(slug).width <= width)
      return [prefix, slug];
  }
  const parts = address ? text.match(/[^/-]*[/-]|[^/-]+$/g) || [] : text.split(/\s+/);
  const words = parts.flatMap((word) => {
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
    const next = line && !address ? `${line} ${word}` : line + word;
    if (ctx.measureText(next).width > width && line) {
      rows.push(line);
      line = word;
    } else line = next;
  }
  if (line) rows.push(line);
  return rows;
}

type LineLayout = {
  x: number;
  y: number;
  width: number;
  lineHeight: number;
  maxLines: number;
  size: number;
  face?: 'display' | 'bold' | 'body';
  minimum?: number;
  address?: boolean;
};

function drawLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  { x, y, width, lineHeight, maxLines, size, face = 'body', minimum = size, address }: LineLayout,
) {
  let rows: string[];
  do {
    ctx.font = `${face === 'body' ? 400 : 700} ${size}px "${face === 'display' ? 'KE Manrope' : 'KE Sans'}", Arial, sans-serif`;
    rows = wrap(ctx, text, width, address);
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
  const edition = useEdition();
  const locale = props.locale ?? edition.locale;
  const t = resultShareCopy(locale);
  const guide = readingCopy(locale);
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
      drawLines(c, t('shareBanner'), {
        x: 98,
        y: top + 72,
        width: 570,
        lineHeight: 31,
        maxLines: 2,
        size: 27,
        face: 'bold',
        minimum: 22,
      });
      c.fillStyle = red;
      drawLines(c, props.category, {
        x: 98,
        y: top + 150,
        width: 570,
        lineHeight: 30,
        maxLines: 1,
        size: 26,
        face: 'bold',
        minimum: 21,
      });
      c.fillStyle = ink;
      let y = drawLines(c, props.title, {
        x: 98,
        y: top + (story ? 270 : 230),
        width: 884,
        lineHeight: story ? 78 : 65,
        maxLines: story ? 4 : 3,
        size: story ? 65 : 54,
        face: 'display',
        minimum: 42,
      });
      c.fillStyle = night;
      y = drawLines(c, props.summary, {
        x: 98,
        y: y + 12,
        width: 884,
        lineHeight: story ? 44 : 38,
        maxLines: 3,
        size: story ? 33 : 29,
        face: 'body',
        minimum: 24,
      });

      const facts = props.facts.slice(0, story ? 3 : 2);
      const space = footer - y - 10;
      const slot = Math.min(story ? 220 : 170, Math.floor(space / Math.max(1, facts.length)));
      y += Math.floor((space - slot * facts.length) / 2);
      for (const [index, fact] of facts.entries()) {
        const baseline = y + 42;
        c.fillStyle = '#bdcbe0';
        c.fillRect(98, y, 884, 2);
        c.fillStyle = red;
        drawLines(c, String(index + 1).padStart(2, '0'), {
          x: 98,
          y: baseline,
          width: 56,
          lineHeight: 34,
          maxLines: 1,
          size: 27,
          face: 'display',
        });
        c.fillStyle = night;
        drawLines(c, fact, {
          x: 164,
          y: baseline,
          width: 818,
          lineHeight: story ? 44 : 39,
          maxLines: 3,
          size: story ? 33 : 30,
          face: 'body',
          minimum: 23,
        });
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
        drawLines(c, t('shareQrCheck', { date: props.checkedAt }), {
          x: 98,
          y: footer + 62,
          width: 595,
          lineHeight: 30,
          maxLines: 2,
          size: 23,
        });
      drawLines(c, props.kind === 'result' ? t('shareQrScan') : guide('guideQr'), {
        x: 98,
        y: footer + 140,
        width: 595,
        lineHeight: 32,
        maxLines: 2,
        size: 26,
        face: 'bold',
      });
      c.fillStyle = ink;
      const readableUrl = new URL(publicUrl);
      drawLines(c, readableUrl.host + readableUrl.pathname, {
        address: true,
        x: 98,
        y: footer + 218,
        width: 595,
        lineHeight: 28,
        maxLines: 3,
        size: 23,
        face: 'body',
        minimum: 19,
      });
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
      lang={LANGUAGES[locale].tag}
      aria-label={props.kind === 'result' ? t('shareResult') : guide('shareGuide')}
    >
      <div>
        <p className="eyebrow">{props.kind === 'result' ? t('shareEyebrow') : guide('shareEyebrow')}</p>
        <h2>{props.kind === 'result' ? t('shareHeading') : guide('shareHeading')}</h2>
        <p>{props.kind === 'result' ? t('shareSummary') : guide('guideSummary')}</p>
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
