import { toCanvas } from 'qrcode';

export async function makeCard({
  link,
  title,
  label,
  result,
  style,
  invitation,
  code,
  color,
}: {
  link: string;
  title: string;
  label: string;
  result: string;
  style: string;
  invitation: string;
  code: string;
  color: string;
}) {
  const qr = document.createElement('canvas');
  const stamp = new Image();
  stamp.src = '/brand/postage.webp';
  await Promise.all([
    stamp.decode(),
    document.fonts.ready,
    toCanvas(qr, link, {
      width: 340,
      margin: 4,
      errorCorrectionLevel: 'M',
      color: { dark: '#102f58', light: '#ffffff' },
    }),
  ]);
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1350;
  const g = c.getContext('2d');
  if (!g) throw Error('No canvas');
  const ink = '#142d56',
    ivory = '#fffbef';
  const box = (x: number, y: number, w: number, h: number, fill: string) => {
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
  };
  const circle = (x: number, y: number, r: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  const text = (s: string, x: number, y: number, w: number, size: number, fill = ink) => {
    g.font = '800 ' + size + 'px "KE Manrope","KE Sans",sans-serif';
    const actual = g.measureText(s).width;
    if (actual > w)
      g.font = '800 ' + Math.floor((size * w) / actual) + 'px "KE Manrope","KE Sans",sans-serif';
    g.fillStyle = fill;
    g.fillText(s, x, y, w);
  };
  box(0, 0, 1080, 1350, color);
  box(52, 52, 976, 1246, ivory);
  text('Korea Experience', 105, 150, 610, 54);
  text('PLAY KOREA    /    ' + code.toUpperCase(), 108, 215, 612, 31);
  g.drawImage(stamp, 697, 55, 300, 201);
  box(52, 274, 976, 565, color);
  circle(905, 345, 180, '#ffffff1e');
  circle(901, 345, 133, '#ffffff18');
  circle(900, 345, 75, '#ff997f');
  circle(900, 345, 15, ivory);
  text(label, 107, 378, 574, 43, ivory);
  text(result, 99, 593, 870, 122, ivory);
  text(style, 108, 744, 856, 50, ivory);
  circle(52, 874, 24, color);
  circle(1028, 874, 24, color);
  text(title, 102, 984, 513, 55);
  text(invitation, 103, 1075, 515, 39, color);
  text('koreaexperience.com/play', 104, 1190, 515, 34);
  g.drawImage(qr, 659, 898);
  return new Promise<Blob>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('No PNG'))), 'image/png'),
  );
}
