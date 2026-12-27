import { toCanvas } from 'qrcode';
import {
  CALCULATOR_URL,
  GROUP_URL,
  leaveByLabels,
  type LeavePlan,
  type TimingStatus,
} from '@/lib/leave-by';

const blue = '#133f9f';
const ink = '#132c50';
const red = '#b6300b';

export async function postcard(plan: LeavePlan, example: boolean, status: TimingStatus) {
  const stamp = new Image();
  stamp.src = '/brand/postage.webp';
  const qr = document.createElement('canvas');
  await Promise.all([
    stamp.decode(),
    document.fonts.load('800 64px "KE Manrope"'),
    document.fonts.load('700 36px "KE Sans"'),
    document.fonts.load('400 32px "KE Sans"'),
    toCanvas(qr, GROUP_URL, {
      errorCorrectionLevel: 'M',
      margin: 4,
      width: 256,
      color: { dark: ink, light: '#ffffff' },
    }),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.fillStyle = '#d8ebf8';
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.save();
  ctx.translate(540, 675);
  ctx.rotate(-0.031);
  ctx.fillStyle = '#ede6cc';
  ctx.fillRect(-484, -621, 968, 1242);
  ctx.restore();
  ctx.save();
  ctx.shadowColor = '#132c5026';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = '#fffcef';
  ctx.fillRect(54, 54, 972, 1242);
  ctx.restore();

  const write = (text: string, x: number, y: number, width: number, font: string, color = ink) => {
    ctx.fillStyle = color;
    ctx.font = font + ', Arial, sans-serif';
    ctx.fillText(text, x, y, width);
  };
  const rule = (y: number, dashed = false) => {
    ctx.strokeStyle = dashed ? '#8093ac' : blue;
    ctx.lineWidth = dashed ? 2 : 4;
    ctx.setLineDash(dashed ? [9, 9] : []);
    ctx.beginPath();
    ctx.moveTo(102, y);
    ctx.lineTo(978, y);
    ctx.stroke();
  };

  const [date, time] = plan.leave.split(' ');
  const previous = date !== plan.departure.slice(0, 10);
  const mode = plan.terminal ? 'INCHEON ' + plan.terminal : 'LAST RIDE';
  ctx.drawImage(stamp, 692, 35, 306, 211);
  write('Korea Experience', 102, 140, 570, '800 43px "KE Manrope"', blue);
  write((example ? 'EXAMPLE   /   ' : '') + mode, 103, 201, 570, '700 35px "KE Sans"', red);
  rule(253);
  write('Leave by', 102, 339, 860, '800 60px "KE Manrope"', blue);
  write(time, 92, 519, 850, '800 212px "KE Manrope"', blue);
  write(date + ' KST', 104, 599, 535, '700 54px "KE Sans"');
  if (previous) write('Previous day', 639, 599, 335, '700 44px "KE Sans"', red);
  rule(645, true);

  const row = (label: string, clock: string, y: number) => {
    write(label, 103, y, 348, '400 39px "KE Sans"');
    ctx.textAlign = 'right';
    write(clock + ' KST', 978, y, 510, '700 44px "KE Sans"');
    ctx.textAlign = 'left';
  };
  const labels = leaveByLabels(plan, status);
  row(labels.checkpoint, plan.checkpoint, 712);
  row(labels.departure, plan.departure, 779);
  rule(824, true);

  write(labels.allowances, 103, 884, 874, '700 36px "KE Sans"');
  const check = plan.terminal
    ? 'Check your terminal and bag-drop deadline with the airline.'
    : 'Check your stop, direction and every connection.';
  write(
    labels.warning || check,
    103,
    947,
    874,
    '400 35px "KE Sans"',
    status === 'upcoming' ? ink : red,
  );
  rule(990);

  ctx.drawImage(qr, 722, 1016);
  write('Plan your own trip', 103, 1099, 590, '800 46px "KE Manrope"', blue);
  write('Scan to open a fresh calculator.', 103, 1160, 590, '400 34px "KE Sans"');
  write(CALCULATOR_URL, 103, 1221, 590, '700 28px "KE Sans"', blue);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG unavailable'));
    }, 'image/png');
  });
}
