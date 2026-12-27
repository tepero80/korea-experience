import { toCanvas } from 'qrcode';
import type { cultureCard } from '@/lib/culture-card';

type Card = ReturnType<typeof cultureCard>;

export async function paintPostcard(canvas: HTMLCanvasElement, card: Card, active: () => boolean) {
  const ink = '#132c50';
  const paper = '#fffcef';
  const stamp = new Image();
  stamp.src = '/brand/postage.webp';
  const qr = document.createElement('canvas');
  await Promise.all([
    stamp.decode(),
    document.fonts.load('800 60px "KE Manrope"'),
    document.fonts.load('700 42px "KE Sans"'),
    document.fonts.load('800 150px "Pretendard Variable"', card.hangul),
    toCanvas(qr, card.url, {
      width: 265,
      margin: 4,
      errorCorrectionLevel: 'M',
      color: { dark: ink, light: '#ffffff' },
    }),
  ]);
  if (!active()) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const { color } = card;

  const write = (
    text: string,
    x: number,
    y: number,
    width: number,
    size: number,
    face = 'KE Manrope',
    fill = ink,
  ) => {
    const weight = face === 'KE Sans' ? 700 : 800;
    ctx.fillStyle = fill;
    ctx.font = weight + ' ' + size + 'px "' + face + '", sans-serif';
    const measured = ctx.measureText(text).width;
    if (measured > width) {
      ctx.font =
        weight + ' ' + Math.floor((size * width) / measured) + 'px "' + face + '", sans-serif';
    }
    ctx.fillText(text, x, y, width);
  };

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = paper;
  ctx.fillRect(38, 38, 1004, 1274);
  ctx.drawImage(stamp, 675, 34, 320, 221);
  write('Korea Experience', 93, 137, 560, 48, 'KE Manrope', color);
  write(card.label.toUpperCase(), 95, 203, 560, 37, 'KE Sans');

  // A sunrise over folded hills. Keep the letter forms against a solid background.
  ctx.fillStyle = '#d8ebf8';
  ctx.fillRect(86, 274, 908, 443);
  ctx.fillStyle = '#ffad5a';
  ctx.beginPath();
  ctx.arc(794, 563, 100, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(86, 717);
  ctx.bezierCurveTo(274, 462, 395, 695, 602, 608);
  ctx.bezierCurveTo(785, 509, 840, 701, 994, 529);
  ctx.lineTo(994, 717);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(86, 717);
  ctx.lineTo(86, 586);
  ctx.bezierCurveTo(245, 599, 379, 728, 573, 633);
  ctx.bezierCurveTo(780, 532, 869, 702, 994, 634);
  ctx.lineTo(994, 717);
  ctx.fill();

  ctx.textAlign = 'center';
  write(card.hangul, 540, 480, 833, 177, 'Pretendard Variable', color);
  write(card.title, 540, 838, 895, 100, 'KE Manrope', color);
  const lines = card.slug === 'convenience-store-meals' ? card.detail.split(' + ') : [card.detail];
  if (lines.length === 3) {
    write(lines.slice(0, 2).join(' + '), 540, 907, 890, 43, 'KE Sans');
    write('+ ' + lines[2], 540, 957, 890, 43, 'KE Sans');
  } else {
    write(card.detail, 540, 930, 890, 47, 'KE Sans');
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  ctx.fillRect(86, 989, 908, 4);
  ctx.drawImage(qr, 729, 1015);
  write(card.invitation, 91, 1112, 615, 54, 'KE Manrope', color);
  write('koreaexperience.com', 92, 1193, 616, 39, 'KE Sans');
  write('/tools/' + card.slug, 92, 1242, 616, 39, 'KE Sans');
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG unavailable'));
    }, 'image/png');
  });
}
