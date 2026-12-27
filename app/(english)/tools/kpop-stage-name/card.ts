import { toCanvas } from 'qrcode';
import { groupSize, type Member } from '@/lib/debut';

const blue = '#133f9f';
const ink = '#132c50';
const ice = '#d8ebf8';
const coral = '#ff8877';
const paper = '#fffcef';

export async function debutCard(members: Member[], link: string) {
  const stamp = new Image();
  stamp.src = '/brand/postage.webp';
  const qr = document.createElement('canvas');
  await Promise.all([
    stamp.decode(),
    document.fonts.load('800 64px "KE Manrope"'),
    document.fonts.load('700 36px "KE Sans"'),
    document.fonts.load(
      '700 36px "Pretendard Variable"',
      members.map((member) => member.hangul).join(''),
    ),
    toCanvas(qr, link, { errorCorrectionLevel: 'M', margin: 4, width: 276, color: { dark: ink } }),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const write = (
    text: string,
    x: number,
    y: number,
    width: number,
    size: number,
    color = ink,
    family = 'KE Sans',
  ) => {
    ctx.fillStyle = color;
    ctx.font =
      (family === 'KE Manrope' ? '800 ' : '700 ') + size + 'px "' + family + '", Arial, sans-serif';
    ctx.fillText(text, x, y, width);
  };
  const circle = (x: number, y: number, radius: number, fill: string | CanvasGradient) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  ctx.fillStyle = ice;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(54, 54, 972, 1242);
  write('Korea Experience', 108, 138, 600, 47, blue, 'KE Manrope');
  write('SEOUL    /    K-POP DEBUT PASS', 110, 193, 560, 34, ink);
  ctx.drawImage(stamp, 706, 30, 290, 200);

  const first = members[0];
  const solo = members.length === 1;
  const full = members.length === groupSize;
  ctx.fillStyle = blue;
  ctx.fillRect(54, 235, 972, 354);
  ctx.save();
  ctx.beginPath();
  ctx.rect(54, 235, 972, 354);
  ctx.clip();
  const sheen = ctx.createConicGradient(-0.4, 940, 390);
  [ice, '#57adff', '#ffe2a6', '#fafaff', '#bfadff', ice, '#73baff', '#ffd5c8', ice].forEach(
    (color, i) => sheen.addColorStop(i / 8, color),
  );
  circle(940, 390, 188, sheen);
  circle(940, 390, 71, coral);
  circle(940, 390, 26, blue);
  ctx.translate(795, 484);
  ctx.scale(1.7, 1.7);
  ctx.fillStyle = paper;
  ctx.fill(new Path2D('M0 -52 Q5 -5 45 0 Q5 5 0 52 Q-5 5 -45 0 Q-5 -5 0 -52Z'));
  ctx.restore();

  write(solo ? 'STAGE NAME' : 'OUR GROUP', 110, 318, 560, 36, ice);
  write(solo ? first.name : first.group, 99, 453, 625, 138, paper, 'KE Manrope');
  if (solo) {
    write(first.hangul, 110, 535, 230, 54, paper, 'Pretendard Variable');
    write(first.role + '  /  ' + first.concept, 368, 534, 335, 39, ice);
  } else {
    write(full ? 'Lineup complete' : members.length + ' of 4 spots filled', 110, 534, 570, 48, ice);
  }

  write(solo ? first.group : 'The lineup', 108, 669, 790, 50, blue, 'KE Manrope');
  for (let index = 0; index < groupSize; index++) {
    const y = 742 + index * 66;
    const member = members[index];
    write('0' + (index + 1), 112, y, 64, 33, blue);
    if (member) {
      write(member.name, 186, y, 195, 38, ink, 'KE Manrope');
      write(member.hangul, 410, y, 125, 32, ink, 'Pretendard Variable');
      write(member.role, 554, y, 201, 35);
      write(member.concept, 771, y, 211, 35);
    } else {
      ctx.fillStyle = ice;
      ctx.fillRect(186, y - 12, 774, 4);
    }
  }

  ctx.strokeStyle = '#7892b2';
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(54, 990);
  ctx.lineTo(1026, 990);
  ctx.stroke();
  circle(54, 990, 25, ice);
  circle(1026, 990, 25, ice);
  ctx.drawImage(qr, 710, 1004);
  write(full ? 'Meet the group' : 'Join ' + first.group, 108, 1116, 584, 57, blue, 'KE Manrope');
  write(
    full ? 'Scan to see the lineup.' : 'Scan to claim your spot in five taps.',
    110,
    1177,
    580,
    38,
  );
  write(link.split('?')[0], 110, 1240, 584, 30, blue);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG unavailable'));
    }, 'image/png');
  });
}
