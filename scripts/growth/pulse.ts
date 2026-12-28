import fs from 'node:fs';
import { periodStart, periodEnd } from '../reporting/sprint-plan';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { localDate, analyticsZone } from '../reporting/growth-goals';
import { DEBUT_PATH } from '../../lib/debut-campaign';
import { isPlayId } from '../../lib/play/campaign';

export function slot(now: Date) {
  return (
    localDate(now, analyticsZone) +
    '-' +
    new Intl.DateTimeFormat('en-GB', {
      timeZone: analyticsZone,
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(now)
  );
}
const count = (n: unknown): n is number => Number.isSafeInteger(n) && Number(n) >= 0;
export function rateSignal(
  top: number | undefined,
  bottom: number | undefined,
  min: number,
  threshold: number,
) {
  return count(top) && count(bottom) && bottom >= min && top <= bottom && top / bottom < threshold;
}
type Signals = {
  matched?: boolean;
  browserVisits: number | null;
  priorVisits: (number | null)[];
  exposures?: number;
  clicks?: number;
  starts?: number;
  completions?: number;
  sharers?: number;
  engaged?: number;
  baseline?: number[];
  ageHours?: number;
};
function median(samples: (number | null)[]) {
  const sorted = samples.filter(count).sort((a, b) => a - b);
  if (sorted.length < 3) return null;
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
}
export function assess(x: Signals) {
  const flags: string[] = [];
  const base = median(x.priorVisits);
  if (count(x.browserVisits) && x.browserVisits >= 50 && base && x.browserVisits >= base * 5)
    flags.push('surge');
  if (x.matched !== true) return flags;
  if (rateSignal(x.clicks, x.exposures, 1000, 0.005)) flags.push('change-opening');
  if (rateSignal(x.completions, x.starts, 30, 0.5)) flags.push('simplify');
  if (rateSignal(x.sharers, x.completions, 30, 0.05)) flags.push('improve-invite');
  const norm = median(x.baseline ?? []);
  if (norm && count(x.engaged) && x.engaged >= norm * 3) flags.push('expand');
  if (x.engaged === 0 && Number.isFinite(x.ageHours) && (x.ageHours ?? 0) >= 72)
    flags.push('reduce');
  return flags;
}
type Stats = Awaited<ReturnType<typeof import('../reporting/sprint-pulse').collectPulse>>;
type Pulse = {
  at: string;
  stats: Stats;
  alarms: string[];
  checks: { path: string; ok: boolean; status: number | null }[];
  decisions: { id: string; signals: string[] }[];
};
const labels: Record<string, string> = {
  surge: '급증 출처 대조',
  'change-opening': '첫 장면과 링크 안내 개선',
  simplify: '이탈 단계 단축',
  'improve-invite': '초대 이유와 카드 개선',
  expand: '24시간 내 후속·현지화',
  reduce: '신규 제작 축소',
};
function escape(v: unknown) {
  return String(v ?? '미확인')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
function table(head: string, rows: unknown[][]) {
  return (
    '<div><table><thead><tr>' +
    head
      .split('|')
      .map((x) => '<th>' + escape(x) + '</th>')
      .join('') +
    '</tr></thead><tbody>' +
    rows
      .map((cells) => '<tr>' + cells.map((c) => '<td>' + escape(c) + '</td>').join('') + '</tr>')
      .join('') +
    '</tbody></table></div>'
  );
}
export function pulsePage({ at, stats: s, checks, alarms, decisions }: Pulse) {
  const time = (d: string) => new Date(d).toLocaleString('ko-KR', { timeZone: analyticsZone });
  return `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>시간별 운영 점검</title>
 <style>body{max-width:980px;margin:auto;padding:4vw;font:16px/1.6 system-ui;background:#fcf8ee;color:#142d55}h1,h2{color:#163f9c}h2{margin-top:1.7em}table{border-collapse:collapse;background:#fff;width:100%}div{overflow:auto}th,td{text-align:left;padding:9px;border-bottom:1px solid #d1dce5}th{color:white;background:#183d86}strong{color:#b8351c}small{color:#40537a}</style>
 <h1>시간별 운영 점검</h1><p>한국 시간 ${escape(time(at))} · 비공개</p>
 <strong>${escape(alarms.map((a) => labels[a] ?? a).join(' · ') || '조건에 맞는 경보 없음')}</strong>
 <h2>직전 한 시간</h2><p>${escape(time(s.end))} 직전까지의 Cloudflare 관측값입니다. 브라우저 방문과 HTML 요청을 일간 방문자에 더하지 않습니다.</p>
 ${table('브라우저 방문|페이지 로드|서버 HTML|최대 표본 간격', [[s.browserVisits, s.browserViews, s.serverHtml, s.sampleInterval]])}
 <h2>GA4 시간별 잠정치</h2><small>한국 날짜별 전체 사용자는 growth-90-latest.md에서 확인하세요. 시간별 사용자는 합산하지 않습니다.</small>
 ${table('시간|사용자|조회', s.gaHours?.map((h) => [h.hour, h.users, h.views]) ?? [['미확인']])}
 <h2>오늘과 어제의 체험 유입</h2>${table('출처|콘텐츠|세션|참여 세션', s.playArrivals?.map((t) => [t.source, t.content, t.sessions, t.engaged]) ?? [['미확인']])}
 ${table('동의 후 행동|횟수', Object.entries(s.actions ?? { 미확인: null }))}
 <h2>조치 후보</h2>${table('체험|근거가 있는 제안', decisions.length ? decisions.map((d) => [d.id, d.signals.map((k) => labels[k]).join(' · ')]) : [['비교 가능한 표본 대기']])}
 <h2>운영 주소</h2>${table(
   '경로|응답|판정',
   checks.map((r) => [r.path, r.status, r.ok ? '정상' : '확인 필요']),
 )}</html>`;
}
export function observations(value: unknown, now: Date) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((row) => {
    if (
      !row ||
      !isPlayId(row.id) ||
      row.matched !== true ||
      typeof row.publishedAt !== 'string' ||
      typeof row.observedAt !== 'string' ||
      !row.evidence ||
      !Array.isArray(row.baseline ?? [])
    )
      return [];
    const ageHours = (Date.parse(row.observedAt) - Date.parse(row.publishedAt)) / 3600000;
    if (!Number.isFinite(ageHours) || ageHours < 0 || Date.parse(row.observedAt) > now.getTime())
      return [];
    const signals = assess({ ...row, ageHours, browserVisits: null, priorVisits: [] });
    return signals.length ? [{ id: row.id, signals }] : [];
  });
}
async function health(route: string) {
  try {
    const r = await fetch('https://koreaexperience.com' + route, {
      redirect: 'manual',
      signal: AbortSignal.timeout(12000),
      headers: { 'User-Agent': 'KoreaExperienceOwnerHealthCheck/1.0' },
    });
    const loc = r.headers.get('location');
    const to = loc ? new URL(loc, r.url) : null;
    const ok =
      route === '/debut'
        ? r.status === 302 &&
          to?.origin === 'https://koreaexperience.com' &&
          to.pathname === DEBUT_PATH
        : r.status === 200 &&
          !!r.headers.get('content-type')?.includes('text/html') &&
          (await r.text()).includes('<h1');
    if (!r.bodyUsed) await r.body?.cancel();
    return { path: route, ok: !!ok, status: r.status };
  } catch {
    return { path: route, ok: false, status: null };
  }
}
export const healthRoutes = ['/', '/debut', DEBUT_PATH, '/instagram', '/play'];
export function eligibleHour(now: Date) {
  const measured = slot(new Date(now.getTime() - 3600000)).slice(0, 10);
  return measured >= periodStart && measured <= periodEnd;
}
export function reportStatus(value: Pick<Pulse, 'checks'>) {
  return Array.isArray(value?.checks) &&
    healthRoutes.every((path) => value.checks.some((c) => c.path === path && c.ok === true)) &&
    value.checks.every((c) => c?.ok === true)
    ? 0
    : 1;
}
export function reportPulse(file: string, entry: Pulse, key: string) {
  if (
    !entry?.at ||
    slot(new Date(entry.at)) !== key ||
    !Array.isArray(entry.alarms) ||
    !Array.isArray(entry.decisions)
  )
    throw Error('Incomplete hourly observation');
  console.log(file, entry.alarms, entry.decisions.length, 'actionable signals');
  if (reportStatus(entry)) process.exitCode = 1;
}
async function run() {
  const now = new Date(),
    key = slot(now),
    day = key.slice(0, 10);
  if (!eligibleHour(now)) throw Error('Outside visitor sprint');
  const dir = '.private/reports/' + day + '/hourly',
    file = dir + '/' + key + '.json';
  fs.mkdirSync(dir, { mode: 0o700, recursive: true });
  const reuse = () => reportPulse(file, JSON.parse(fs.readFileSync(file, 'utf8')), key);
  if (fs.existsSync(file)) return reuse();
  const lock = file + '.lock';
  const fd = fs.openSync(lock, 'wx', 0o600);
  try {
    fs.writeFileSync(fd, String(process.pid));
    if (fs.existsSync(file)) return reuse();
    const { collectPulse } = await import('../reporting/sprint-pulse');
    const routes = healthRoutes;
    const [stats, checks] = await Promise.all([collectPulse(now), Promise.all(routes.map(health))]);
    const alarms = assess(stats);
    for (const c of checks) if (!c.ok) alarms.push(c.path + ' 응답 확인');
    if (stats.browserVisits == null && stats.serverHtml == null)
      alarms.push('Cloudflare 집계 확인');
    if (!stats.gaHours) alarms.push('GA4 수집 지연 또는 접근 확인');
    const signalFile = '.private/editorial/play-observations.json';
    const decisions = observations(
      fs.existsSync(signalFile) ? JSON.parse(fs.readFileSync(signalFile, 'utf8')) : [],
      now,
    );
    const pulse = { at: now.toISOString(), stats, checks, alarms, decisions };
    const save = (f: string, s: string) => {
      const tmp = f + '.' + process.pid;
      fs.writeFileSync(tmp, s, { flag: 'wx', mode: 0o600 });
      fs.renameSync(tmp, f);
    };
    save('.private/reports/sprint-latest.html', pulsePage(pulse));
    save(file, JSON.stringify(pulse, null, 2) + '\n');
    reportPulse(file, pulse, key);
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(lock);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href)
  void run();
