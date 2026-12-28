import { isPlayId, tracks } from './campaign';
export { tracks };
export function makeId(category: string, n: number) {
  return category + '-' + String(n).padStart(2, '0');
}
export function roundIds(id: string) {
  if (!isPlayId(id)) throw Error('Unknown challenge');
  const [category, x] = id.split('-'),
    offset = Number(x) - 1,
    base = offset - (offset % 3);
  return [0, 1, 2].map((i) => makeId(category, base + 1 + ((offset + i) % 3)));
}
export function nextIds(id: string) {
  const [cat, x] = id.split('-'),
    i = tracks.findIndex((c) => c === cat),
    n = Number(x);
  return [
    makeId(cat, ((n + 2) % 30) + 1),
    makeId(tracks[(i + 1) % 10], n),
    makeId(tracks[(i + 4) % 10], n),
  ];
}
export function comeback(koreanDay: string) {
  const day = Math.floor((Date.parse(koreanDay) - Date.UTC(2026, 11, 28)) / 86400000);
  const n = ((day % 300) + 300) % 300;
  return makeId(tracks[n % 10], 1 + Math.floor(n / 10));
}
export function dayKey(date: Date) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(date);
}
export function readHistory(raw: string | null) {
  try {
    const data: unknown = JSON.parse(raw ?? 'null');
    return Array.isArray(data) ? [...new Set(data.filter(isPlayId))].slice(0, 12) : [];
  } catch {
    return [];
  }
}
export function outcome(picks: number[], answers: (number | undefined)[]) {
  if (picks.length !== 3 || picks.some((x) => !Number.isInteger(x) || x < 0 || x > 2))
    throw Error('Incomplete round');
  const score =
    answers.length === 3 && answers.every((x) => x != null)
      ? picks.filter((p, i) => p === answers[i]).length
      : null;
  const style = (picks[0] + picks[1] * 2 + picks[2] * 3) % 6;
  return { style, score };
}
export function pairIndex(a: number, b: number) {
  const d = Math.abs(a - b);
  return Math.min(d, 6 - d);
}
