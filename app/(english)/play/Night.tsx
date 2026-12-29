import { useState } from 'react';
import type { Language } from '@/lib/play/words';
import css from './deck.module.css';

const copy = {
  en: [
    'Your Seoul night',
    'Invited player',
    'Invite sender',
    'Send your invite. When your friend plays, they’ll unlock a plan for two.',
    'Copy our plan',
    'Plan copied',
    [
      'Find a place to watch the lights come on.',
      'Name your night like a Korean drama.',
      'Pick a street snack to split.',
      'Choose a street neither of you knows.',
      'Find a quiet window seat.',
      'Direct a four-frame photo booth shoot.',
    ],
    [
      'Pick a song for the walk home.',
      'Write the last line of the scene.',
      'Choose a dessert by its color.',
      'Lead a five-minute detour.',
      'Sketch one detail the other person missed.',
      'Invent a victory pose for the two of you.',
    ],
  ],
  ja: [
    'ふたりのソウルの夜',
    '招待された人',
    '招待した人',
    '招待リンクを送ろう。友だちが遊ぶと、ふたりのプランが出ます。',
    'プランをコピー',
    'コピーしました',
    [
      '街に明かりがともるのを見られる場所を探す。',
      '今夜に韓国ドラマ風のタイトルをつける。',
      'ふたりで分ける屋台のおやつを選ぶ。',
      'ふたりとも知らない通りを選ぶ。',
      '静かな窓際の席を探す。',
      'プリクラの4つのポーズを決める。',
    ],
    [
      '帰り道の曲を選ぶ。',
      'ラストシーンの台詞を書く。',
      '色でデザートを選ぶ。',
      '5分だけ寄り道を案内する。',
      '相手が見落としたものを一つ描く。',
      'ふたりの決めポーズを考える。',
    ],
  ],
  es: [
    'Una noche en Seúl',
    'Quien recibió la invitación',
    'Quien invitó',
    'Envía la invitación. Cuando la otra persona juegue, descubrirá un plan para dos.',
    'Copiar el plan',
    'Plan copiado',
    [
      'Busca un sitio para ver cómo se enciende la ciudad.',
      'Ponle a la noche un título de serie coreana.',
      'Elige algo para compartir en un puesto callejero.',
      'Busca una calle que no conozcáis.',
      'Busca una mesa tranquila junto a la ventana.',
      'Dirige cuatro poses en un fotomatón.',
    ],
    [
      'Elige una canción para la vuelta.',
      'Escribe la última frase de la escena.',
      'Elige un postre por su color.',
      'Guía un desvío de cinco minutos.',
      'Dibuja un detalle que la otra persona no haya visto.',
      'Inventa una pose de victoria para los dos.',
    ],
  ],
  id: [
    'Semalam di Seoul',
    'Yang diajak',
    'Yang mengajak',
    'Kirim undangan. Setelah bermain, temanmu akan melihat rencana untuk kalian berdua.',
    'Salin rencana',
    'Rencana disalin',
    [
      'Cari tempat untuk melihat lampu kota mulai menyala.',
      'Beri judul ala drama Korea untuk malam ini.',
      'Pilih jajanan untuk dimakan berdua.',
      'Pilih jalan yang belum pernah kalian lewati.',
      'Cari kursi tenang dekat jendela.',
      'Atur empat gaya di bilik foto.',
    ],
    [
      'Pilih lagu untuk perjalanan pulang.',
      'Tulis dialog terakhir adegan ini.',
      'Pilih pencuci mulut berdasarkan warna.',
      'Ajak temanmu memutar selama lima menit.',
      'Gambar satu hal kecil yang terlewat oleh temanmu.',
      'Buat pose kemenangan berdua.',
    ],
  ],
  th: [
    'คืนของเราในโซล',
    'คนที่ได้รับคำชวน',
    'คนที่ชวน',
    'ส่งลิงก์ชวนเพื่อนมาเล่น เมื่อเล่นจบ เพื่อนจะเห็นแผนสำหรับสองคน',
    'คัดลอกแผน',
    'คัดลอกแล้ว',
    [
      'หาที่ชมแสงไฟยามค่ำของเมือง',
      'ตั้งชื่อคืนนี้ให้เหมือนซีรีส์เกาหลี',
      'เลือกของกินริมทางมาแบ่งกัน',
      'เลือกถนนที่ทั้งคู่ไม่เคยไป',
      'หาที่นั่งเงียบ ๆ ริมหน้าต่าง',
      'คิดท่าโพสสี่ท่าในตู้ถ่ายรูป',
    ],
    [
      'เลือกเพลงสำหรับขากลับ',
      'เขียนบทพูดสุดท้ายของฉาก',
      'เลือกของหวานจากสี',
      'พาเพื่อนเดินอ้อมห้านาที',
      'วาดสิ่งเล็ก ๆ ที่เพื่อนมองข้าม',
      'คิดท่าฉลองชัยสำหรับสองคน',
    ],
  ],
} as const;

export default function Night({
  locale,
  guest,
  profile,
}: {
  locale: Language;
  guest: number | null;
  profile: number;
}) {
  const [title, joiner, inviter, prompt, button, done, first, second] = copy[locale];
  const [status, setStatus] = useState<'ready' | 'copied' | 'manual'>('ready');
  if (guest === null) return <p className={css.banner}>{prompt}</p>;
  const hostAction = first[guest];
  const guestAction = second[profile];
  const plan = [title, inviter + ' · ' + hostAction, joiner + ' · ' + guestAction].join('\n');
  async function sendPlan() {
    try {
      await navigator.clipboard.writeText(plan);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }
  return (
    <section className={css.night}>
      <h3>{title}</h3>
      <p>
        <b>01 · {inviter}</b>
        {hostAction}
      </p>
      <p>
        <b>02 · {joiner}</b>
        {guestAction}
      </p>
      <button type="button" className={css.clear} onClick={sendPlan}>
        {button}
      </button>
      <span role="status">{status === 'copied' ? ' ✓ ' + done : ''}</span>
      {status === 'manual' && (
        <textarea
          aria-label={title}
          readOnly
          rows={4}
          value={plan}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </section>
  );
}
