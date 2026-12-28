import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { challenges } from '../../lib/play/catalog';
import { playLink, type PlaySource, isPlayId } from '../../lib/play/campaign';
import { tracks } from '../../lib/play/round';
import { analyticsZone, localDate, shiftDate } from '../reporting/growth-goals';
import { periodStart, periodEnd, paceTarget } from '../reporting/sprint-plan';

type Hold = { day: string; time: string; channel: string };
type Delivery = Hold & {
  id: string;
  status: 'scheduled' | 'published' | 'uncertain' | 'blocked';
  url?: string;
  verifiedAt?: string;
};
const slots: [PlaySource, string][] = [
  ['youtube', '11:10'],
  ['threads', '12:10'],
  ['pinterest', '12:30'],
  ['tiktok', '13:40'],
  ['instagram', '14:30'],
  ['threads', '15:50'],
  ['pinterest', '16:30'],
  ['youtube', '18:10'],
  ['instagram', '19:20'],
  ['tiktok', '20:40'],
  ['threads', '21:30'],
  ['pinterest', '22:30'],
  ['bluesky', '14:00'],
  ['bluesky', '20:00'],
  ['itch', '17:10'],
  ['directory', '19:40'],
];
const order: Record<string, PlaySource> = {
  stage: 'youtube',
  drama: 'tiktok',
  friends: 'instagram',
  travel: 'pinterest',
  hangul: 'youtube',
  games: 'tiktok',
  food: 'threads',
  life: 'pinterest',
  name: 'bluesky',
  style: 'bluesky',
};
export function performanceMix(days: (number | null)[], targets: number[]) {
  return (
    days.length === 2 &&
    targets.length === 2 &&
    days.every((n, i) => n != null && n >= 0 && n < targets[i])
  );
}
export { paceTarget };
export function adjust(
  now: Date,
  history: Record<string, number>,
  evidence: { id: string; signals: string[] }[],
) {
  const days = [-5, -4].map((i) => shiftDate(localDate(now, analyticsZone), i));
  const goals = days.map(paceTarget);
  const reset =
    goals.every((g) => g !== null) &&
    performanceMix(
      days.map((day) => history[day] ?? null),
      goals as number[],
    );
  const expand = new Set(
    evidence
      .filter((row) => row.signals.includes('expand') && isPlayId(row.id))
      .map((row) => row.id.split('-')[0]),
  );
  const reduce = new Set(
    evidence
      .filter((row) => row.signals.includes('reduce') && isPlayId(row.id))
      .map((row) => row.id.split('-')[0]),
  );
  const offset = reset ? now.getUTCDate() % tracks.length : 0;
  const rotated = [...tracks.slice(offset), ...tracks.slice(0, offset)];
  const weight = (cat: string) => (expand.has(cat) ? 0 : reduce.has(cat) ? 2 : 1);
  return { days, goals, reset, order: rotated.sort((a, b) => weight(a) - weight(b)) };
}

export function suggest(start: string, holds: Hold[], ledger: Delivery[], priority: string[] = []) {
  const sent = new Set(ledger.map((item) => item.id));
  const categories = [...new Set([...priority, ...tracks])];
  const pending = challenges
    .filter((card) => !sent.has(card.id))
    .sort(
      (a, b) =>
        Number(a.id.slice(-2)) - Number(b.id.slice(-2)) ||
        categories.indexOf(a.category) - categories.indexOf(b.category),
    );
  const plan = [];
  let day = start < periodStart ? periodStart : start;
  for (; day <= periodEnd && pending.length; day = shiftDate(day, 1)) {
    const reserved = [...holds, ...ledger].filter((row) => row.day === day);
    const used = ledger.filter((row) => row.day === day).length;
    const free: typeof slots = [];
    for (const entry of slots) {
      const [src, hour] = entry;
      const existing = reserved.filter((x) => x.channel === src);
      const cap = slots.filter(([ch]) => ch === src).length;
      if (existing.length + free.filter(([ch]) => ch === src).length >= cap) continue;
      if (
        existing.some(
          (x) =>
            Math.abs(
              Date.parse(day + 'T' + x.time + ':00Z') - Date.parse(day + 'T' + hour + ':00Z'),
            ) < 3600000,
        )
      )
        continue;
      free.push(entry);
    }
    if (day === start && priority.length) {
      // Offer one additional experiment to each of the first two priorities.
      for (const preferred of priority.slice(0, 2).reverse()) {
        const at = pending.findIndex((item, i) => i >= 10 && item.category === preferred);
        if (at >= 10) pending.unshift(...pending.splice(at, 1));
      }
    }
    for (let i = used; i < 10 && pending.length && free.length; i++) {
      const item = pending.shift()!;
      const preferred = free.findIndex(([src]) => src === order[item.category]);
      const [channel, time] = free.splice(Math.max(0, preferred), 1)[0];
      plan.push({
        id: item.id,
        title: item.title,
        day,
        time,
        channel,
        state: 'candidate',
        link: playLink(item.id, channel, 'post'),
        review: ['bluesky', 'itch', 'directory'].includes(channel)
          ? 'Check eligibility and brand identity. No repeated promotion. Hold until cleared.'
          : 'Verify the live link and the approved channel before posting',
      });
    }
  }
  return plan;
}
const publishers: Partial<Record<PlaySource, RegExp>> = {
  instagram: /^(?:www\.)?instagram\.com\/(?:koreaexperiencecom\/)?(?:reel|p)\/[\w-]+\/?$/,
  threads: /^(?:www\.)?threads\.(?:net|com)\/@koreaexperiencecom\/post\/[\w-]+\/?$/,
  youtube: /^(?:www\.)?youtube\.com\/shorts\/[\w-]{11}\/?$/,
  tiktok: /^(?:www\.)?tiktok\.com\/@koreaexperiencecom\/video\/\d+\/?$/,
  pinterest: /^(?:[a-z]+\.)?pinterest\.com\/pin\/\d+\/?$/,
  bluesky: /^bsky\.app\/profile\/[a-z\d.-]+\/post\/[\w-]+\/?$/,
  itch: /^[\w-]+\.itch\.io\/[\w-]+\/?$/,
  reddit: /^(?:www\.)?reddit\.com\/r\/[\w-]+\/comments\/[a-z\d]+(?:\/[\w-]+)?\/?$/,
};
export function publishedCount(ledger: Delivery[], now: Date) {
  const ids = new Set<string>(),
    posts = new Set<string>();
  for (const row of ledger) {
    if (
      row.status !== 'published' ||
      !row.url ||
      !row.verifiedAt ||
      !isPlayId(row.id) ||
      !Object.hasOwn(publishers, row.channel)
    )
      continue;
    const instant = Date.parse(row.day + 'T' + row.time + ':00+09:00'),
      observed = Date.parse(row.verifiedAt);
    if (
      !(instant <= observed && observed <= now.getTime()) ||
      row.day < periodStart ||
      row.day > periodEnd
    )
      continue;
    let u: URL;
    try {
      u = new URL(row.url);
    } catch {
      continue;
    }
    if (
      u.protocol !== 'https:' ||
      u.username ||
      u.password ||
      !publishers[row.channel as PlaySource]?.test(u.host + u.pathname)
    )
      continue;
    const key = row.channel + '/' + u.pathname.split('/').filter(Boolean).at(-1);
    if (posts.has(key)) continue;
    posts.add(key);
    ids.add(row.id);
  }
  return ids.size;
}
function hold(row: { dueAt: string; channel: string }): Hold {
  const t = new Date(row.dueAt);
  return {
    channel: row.channel,
    day: localDate(t, analyticsZone),
    time: new Date(t.getTime() + 9 * 3600000).toISOString().slice(11, 16),
  };
}
function read<T>(file: string, fallback: T): T {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
}
export function queue(now: Date, tomorrow: boolean) {
  const day = localDate(now, analyticsZone),
    dir = '.private/reports/' + day + '/sprint';
  const slots = read<{ channel: string; dueAt: string; status: string }[]>(
    '.private/social/state.json',
    [],
  );
  const reserved = slots.filter((x) => x.status !== 'rejected').map(hold);
  const additional = read<Hold[]>('.private/editorial/protected-slots.json', []);
  const ledger = read<Delivery[]>('.private/editorial/play-deliveries.json', []);
  const priority = read<string[]>('.private/editorial/play-priority.json', []);
  if (ledger.some((v) => !isPlayId(v.id) || !v.channel || !v.day || !v.status))
    throw Error('Check play delivery evidence.');
  const start = tomorrow ? shiftDate(day, 1) : day;
  const receipts = read<{ audience?: { settledDays?: { date: string; actual: number }[] } }>(
    '.private/reports/growth-90-latest.json',
    {},
  );
  const history = Object.fromEntries(
    (receipts.audience?.settledDays ?? []).map((r) => [r.date, r.actual]),
  );
  const latest = '.private/reports/' + day + '/hourly';
  const last = fs.existsSync(latest)
    ? fs
        .readdirSync(latest)
        .filter((f) => f.endsWith('.json'))
        .sort()
        .at(-1)
    : undefined;
  const decisions = last
    ? read<{ decisions: { id: string; signals: string[] }[] }>(latest + '/' + last, {
        decisions: [],
      }).decisions
    : [];
  const mix = adjust(now, history, decisions);
  const items = suggest(
    start,
    [...reserved, ...additional],
    ledger,
    mix.reset ||
      decisions.some((row) => row.signals.includes('expand') || row.signals.includes('reduce'))
      ? mix.order
      : priority,
  );
  const proof = {
    generated: now.toISOString(),
    start,
    mix,
    catalog: challenges.length,
    publicEvidence: publishedCount(ledger, now),
    held: ledger.length,
    unallocated: challenges.length - new Set([...ledger, ...items].map((v) => v.id)).size,
    items,
  };
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const file = dir + (tomorrow ? '/tomorrow.json' : '/candidates.json');
  const tmp = file + '.' + process.pid;
  fs.writeFileSync(tmp, JSON.stringify(proof, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  fs.renameSync(tmp, file);
  return proof;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const plan = queue(new Date(), process.argv.includes('--plan'));
  console.log(
    'Candidates only. Public evidence:',
    plan.publicEvidence,
    'Planned:',
    plan.items.length,
    'Unallocated:',
    plan.unallocated,
  );
  console.table(
    plan.items
      .filter((item) => item.day === plan.start)
      .map(({ id, time, channel, state }) => ({ id, time, channel, state })),
  );
}
