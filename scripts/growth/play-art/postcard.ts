import fs from 'node:fs';
import { type Page } from '@playwright/test';
import QRCode from 'qrcode';
import type { Challenge } from '../../../lib/play/catalog';
import { words } from '../../../lib/play/words';
import { tracks } from '../../../lib/play/round';
import type { brief } from './brief';

// Original cut-paper stickers. Each path is drawn around a 200-unit square.
const designs = {
  stage: [
    '#3431a1',
    '#e1fa69',
    '#ff98d6',
    'M-91-43H-42L-28-66H27L42-43H91V69H-91Z',
    'M34 12A34 34 0 1 1-34 12A34 34 0 1 1 34 12M56-21H70',
  ],
  drama: [
    '#8d234a',
    '#ffc7de',
    '#ffce7b',
    'M-85-24L79-70L87-38L-84 10H85V83H-85Z',
    'M-51-32L-27-9M-6-45L19-22M39-57L64-34M-9 32L16 47L-9 62Z',
  ],
  name: [
    '#253377',
    '#ffdc82',
    '#b2bcff',
    'M-9-89A89 89 0 1 0 89 15A78 78 0 0 1-9-89Z',
    'M46-75V-27M22-51H70',
  ],
  food: [
    '#a33223',
    '#ffcf72',
    '#fbb7a5',
    'M-93-12H93Q84 50 31 68V82H-31V68Q-84 50-93-12Z',
    'M-80 14H80M-40-40Q-55-54-40-79M1-40Q-14-57 1-93M42-40Q27-54 42-79',
  ],
  friends: [
    '#802865',
    '#ffba9e',
    '#d9b5ff',
    'M0 82L-71 9C-135-61-39-111 0-53C39-111 135-61 71 9Z',
    'M-60-24Q-56-42-40-42',
  ],
  travel: [
    '#056063',
    '#ade7ff',
    '#ffcc6e',
    'M-92 15L90-81L51 86L-3 45L-41 79L-38 30Z',
    'M-38 31L83-73L-3 45',
  ],
  hangul: [
    '#0a518b',
    '#acebcd',
    '#ffd39e',
    'M-88-73H88V52H0L-49 88V52H-88Z',
    'M-10-49H10M-33-29H33M20 6A20 20 0 1 1-20 6A20 20 0 1 1 20 6',
  ],
  life: [
    '#29604f',
    '#ffde6f',
    '#9ee1e5',
    'M-64 23A64 64 0 0 1 64 23Z',
    'M-93 23H93M-49 52H49M-24 78H24M0-73V-94M-69-44L-86-61M69-44L86-61',
  ],
  style: [
    '#472c78',
    '#e6b2ff',
    '#8ae6cd',
    'M-94-60L-16-22H16L94-60V60L16 22H-16L-94 60Z',
    'M-16-22V22M16-22V22M-49 0H-37M37 0H49',
  ],
  games: [
    '#184984',
    '#b1ed95',
    '#ff9f91',
    'M-67-80H67Q80-80 80-67V67Q80 80 67 80H-67Q-80 80-80 67V-67Q-80-80-67-80Z',
    'M-42-44H-39M42 44H39M0 0H3',
  ],
} as const;

type Brief = ReturnType<typeof brief>;

export async function painter(page: Page, card: Challenge, data: Brief) {
  const inline = (file: string, mime = 'font/woff2') =>
    'data:' + mime + ';base64,' + fs.readFileSync('public/' + file).toString('base64');
  if (/\p{Script=Hangul}/u.test(data.alt + data.hint)) {
    const css = fs.readFileSync(
      'public/fonts/pretendard/pretendardvariable-dynamic-subset.css',
      'utf8',
    );
    await page.addStyleTag({
      content: css.replace(
        /url\(\.\/(.*?\.woff2)\)/g,
        (_, file) => 'url(' + inline('fonts/pretendard/' + file) + ')',
      ),
    });
  }
  const size = data.durationSeconds ? 510 : 285;
  const qr = await QRCode.toDataURL(data.qr, { width: size, margin: 4, errorCorrectionLevel: 'M' });
  return page.evaluateHandle(
    async ({ data, design, topic, prompt, choices, graded, assets, mirrored }) => {
      const canvas = document.createElement('canvas');
      const { width: w, height: h, title, hint, address, id } = data;
      canvas.width = w;
      canvas.height = h;
      const g = canvas.getContext('2d', { alpha: false })!;
      const [bg, accent, pop, shape, detail] = design;
      const paper = '#fff9ea',
        ink = '#142240';
      const qr = new Image(),
        stamp = new Image();
      qr.src = assets.qr;
      stamp.src = assets.stamp;
      await Promise.all([
        qr.decode(),
        stamp.decode(),
        document.fonts.load('750 40px "Pretendard Variable"', data.alt + hint),
      ]);
      for (const [name, url, weight] of [
        ['Head', assets.head, '200 800'],
        ['Body', assets.body, '200 900'],
        ['Serif', assets.serif, '400'],
      ]) {
        document.fonts.add(await new FontFace(name, 'url(' + url + ')', { weight }).load());
      }

      const film = !!data.durationSeconds;
      const x = film ? 86 : 62,
        width = film ? 830 : w - 2 * x;
      const middle = x + width / 2;
      const cut = new Path2D(shape);
      const marks = new Path2D(detail);
      const ray = new Path2D('M0 0L-184 2400H184Z');
      const star = new Path2D('M0-1Q.08-.08 1 0Q.08.08 0 1Q-.08.08-1 0Q-.08-.08 0-1');
      const art = {
        rect(left: number, top: number, width: number, height: number, r: number, color: string) {
          g.fillStyle = color;
          g.beginPath();
          g.roundRect(left, top, width, height, r);
          g.fill();
        },
        label(
          text: string,
          left: number,
          y: number,
          max: number,
          size: number,
          color = paper,
          face = 'Head',
          weight = 800,
          align: CanvasTextAlign = 'left',
          rows = 1,
        ) {
          g.fillStyle = color;
          g.textAlign = align;
          g.textBaseline = 'middle';
          for (; size >= 28; size -= 2) {
            g.font = weight + ' ' + size + 'px ' + face + ', "Pretendard Variable"';
            const lines = [''];
            for (const token of text.split(' ')) {
              const i = lines.length - 1;
              const next = lines[i] ? lines[i] + ' ' + token : token;
              if (g.measureText(next).width <= max) lines[i] = next;
              else lines.push(token);
            }
            if (lines.length > rows || lines.some((s) => g.measureText(s).width > max)) continue;
            lines.forEach((line, i) =>
              g.fillText(line, left, y + (i - (lines.length - 1) / 2) * size * 1.14),
            );
            return;
          }
          throw Error('Text does not fit ' + id + ' — ' + text);
        },
        sticker(cx: number, cy: number, scale: number, t: number) {
          g.save();
          g.translate(cx, cy + 6 * Math.sin(t * 3));
          g.scale(scale, scale);
          g.rotate(-0.16 + 0.12 * Math.sin(2 * t));
          g.lineJoin = 'round';
          g.lineCap = 'round';
          g.lineWidth = 21;
          g.strokeStyle = paper;
          g.stroke(cut);
          g.stroke(marks);
          g.fillStyle = accent;
          g.fill(cut);
          g.strokeStyle = ink;
          g.lineWidth = 8;
          g.stroke(cut);
          g.lineWidth = id.startsWith('games-') ? 20 : 10;
          g.stroke(marks);
          g.restore();
        },
        background(t: number) {
          g.fillStyle = bg;
          g.fillRect(0, 0, w, h);
          g.save();
          g.translate(w * 0.7, h * 0.25);
          g.rotate(0.15 * t);
          for (let i = 0; i < 18; i++) {
            g.rotate(Math.PI / 9);
            g.fillStyle = '#ffffff08';
            g.fill(ray);
          }
          g.restore();
          for (let i = 0; i < 26; i++) {
            g.save();
            g.translate((i * 631 + 39) % w, (i * 857 + 44) % h);
            const r = 8 + 6 * Math.sin(3 * t + i);
            g.scale(r, r);
            g.fillStyle = '#ffffff42';
            g.fill(star);
            g.restore();
          }
          const y = film ? 214 : 90;
          art.label(data.author, x, y, 400, 42);
          art.rect(x, y + 45, width, 3, 0, '#ffffff55');
          g.drawImage(stamp, x + width - 185, y - 67, 196, 135);
        },
        answers(y: number, step: number, t: number) {
          choices.forEach((choice, i) => {
            const p = film ? art.ease((t - 2.35 - i * 0.5) / 0.52) : 1;
            const left = x - 128 * (1 - p),
              top = y + i * step,
              size = step - 19;
            g.save();
            g.globalAlpha = p;
            art.rect(left + 5, top + 8, width, size, 24, ink);
            art.rect(left, top, width, size, 24, paper);
            art.rect(left + 14, top + 14, size - 28, size - 28, 15, accent);
            art.label(
              'ABC'[i],
              left + size / 2,
              top + size / 2,
              size - 30,
              42,
              ink,
              'Head',
              800,
              'center',
            );
            art.label(
              choice,
              left + size + 18,
              top + size / 2,
              width - size - 36,
              film ? 54 : 49,
              ink,
              'Body',
              720,
            );
            g.restore();
          });
        },
        ease(n: number) {
          return 1 - (1 - Math.min(1, Math.max(0, n))) ** 3;
        },
        still() {
          const space = h === 1500 ? 150 : 0;
          const heading = mirrored ? x + 194 : x;
          art.label(topic.toUpperCase(), heading, 210, 500, 32, accent);
          art.label(title, heading, 299 + space * 0.18, width - 194, 74, paper, 'Serif', 400);
          art.sticker(mirrored ? x + 90 : x + width - 90, 267 + space * 0.17, 0.86, 0);
          art.label(prompt, x, 468 + space * 0.42, width, 62, paper, 'Head', 780, 'left', 3);
          art.answers(609 + space * 0.64, 118 + space * 0.1, 0);
          g.drawImage(qr, mirrored ? x + width - qr.width : x, h - 346);
          const textX = mirrored ? x : x + 325,
            max = width - 325;
          art.label('Scan to play', textX, h - 300, max, 58, accent);
          art.label(
            graded ? 'Can you score 3 out of 3?' : 'What’s your play style?',
            textX,
            h - 233,
            max,
            39,
            paper,
            'Body',
            650,
          );
          art.label(address, textX, h - 145, max, 45);
          art.label('Enter ' + id, textX, h - 91, max, 37, accent);
        },
        question(t: number) {
          const slide = art.ease((t - 1.85) / 0.59),
            drop = (1 - slide) * 470;
          const heading = mirrored ? x + 198 * slide : x;
          art.sticker(middle + (mirrored ? -325 : 325) * slide, 535 - 154 * slide, 1.87 - slide, t);
          art.label(topic.toUpperCase(), heading, 349 + drop, 525, 36, accent);
          art.label(title, heading, 434 + drop, width - 198 * slide, 78, paper, 'Serif', 400);
          art.label(prompt, x, 642 + drop, width, 72, paper, 'Head', 780, 'left', 3);
          art.answers(823, 148, t);
          if (t > 3.9) {
            const count = Math.ceil(9 - t);
            art.label('Your pick?', x, 1365, 475, 65, accent);
            for (let i = 0; i < 5; i++)
              art.rect(x + width - 287 + i * 60, 1346, 47, 36, 18, i < count ? pop : '#ffffff44');
          }
        },
        end(t: number) {
          art.label(
            graded ? 'Can you score…' : 'Will you get…',
            middle,
            387,
            width,
            56,
            paper,
            'Body',
            650,
            'center',
          );
          art.label(hint + '?', middle, 505, width, 99, accent, 'Head', 800, 'center');
          const left = middle - qr.width / 2,
            top = 637;
          art.rect(left - 9, top - 9, qr.width + 18, qr.height + 18, 15, paper);
          g.drawImage(qr, left, top);
          art.sticker(mirrored ? left - 95 : left + qr.width + 95, top + 80, 0.69, t);
          art.label('Scan to play', middle, 1221, width, 67, paper, 'Head', 800, 'center');
          art.rect(x, 1297, width, 94, 47, accent);
          art.label(address, middle, 1342, width - 48, 61, ink, 'Body', 780, 'center');
          art.label('Enter ' + id, middle, 1451, width, 46, paper, 'Head', 760, 'center');
        },
      };
      return (t: number) => {
        art.background(t);
        if (!film) art.still();
        else {
          if (t < 9) art.question(t);
          else art.end(t);
          const swipe = (t - 8.65) / 0.7;
          if (swipe > 0 && swipe < 1) art.rect(0, h * (swipe * 2 - 1), w, h, 0, pop);
          art.rect(x, 1532, width, 7, 4, '#ffffff40');
          art.rect(x, 1532, (width * t) / 15, 7, 4, accent);
        }
        return canvas.toDataURL(film ? 'image/jpeg' : 'image/png', 0.96).split(',')[1];
      };
    },
    {
      data,
      topic: words.en.topics[tracks.indexOf(card.category)],
      design: designs[card.category],
      mirrored: ['drama', 'friends', 'travel', 'life', 'style'].includes(card.category),
      prompt: card.prompt,
      choices: card.choices,
      graded: card.correct !== undefined,
      assets: {
        qr,
        stamp: inline('brand/postage.webp', 'image/webp'),
        head: inline('fonts/manrope-latin.woff2'),
        body: inline('fonts/source-sans-3-latin.woff2'),
        serif: inline('fonts/instrument-serif.woff2'),
      },
    },
  );
}
