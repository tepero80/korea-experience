import community from '@/data/community-config.json';

export interface SavedGuide {
  id: string;
  slug: string;
  title: string;
  category: string;
  savedAt: string;
  unavailable?: boolean;
}
export type GuideSummary = Pick<SavedGuide, 'id' | 'slug' | 'title' | 'category'>;
export const SAVED_KEY = 'ke-saved-guides-v1';
/** Keep account-only saves visible even when their guide is no longer published. */
export function mergeAccountSaves(
  local: SavedGuide[],
  accountIds: unknown[],
  catalog: GuideSummary[] | ReadonlyMap<string, GuideSummary>,
  savedAt: string,
): SavedGuide[] {
  const result = [...local];
  const seen = new Set(local.map((item) => item.id));
  const guides = Array.isArray(catalog) ? new Map(catalog.map((item) => [item.id, item])) : catalog;
  for (const id of accountIds) {
    if (typeof id !== 'string' || !id || id.length > 180 || seen.has(id)) continue;
    seen.add(id);
    const guide = guides.get(id);
    const legacySlug = id.startsWith('guide:') ? id.slice(6) : '';
    result.push(
      guide
        ? { ...guide, savedAt }
        : {
            id,
            slug: /^[a-z0-9-]+$/.test(legacySlug) ? legacySlug : 'unavailable-saved-guide',
            title: 'Unavailable saved guide',
            category: 'Saved guide',
            savedAt,
            unavailable: true,
          },
    );
  }
  return result;
}

/** An unreadable list must never be overwritten as if it were empty. */
export function readSaved(): SavedGuide[] | null {
  if (typeof window === 'undefined') return [];
  try {
    const data = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
    if (!Array.isArray(data)) return null;
    return data.filter(
      (v: SavedGuide) =>
        typeof v?.id === 'string' &&
        typeof v.slug === 'string' &&
        /^[a-z0-9-]+$/.test(v.slug) &&
        typeof v.title === 'string',
    );
  } catch {
    return null;
  }
}
export function writeSaved(items: SavedGuide[]) {
  localStorage.setItem(SAVED_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event('ke-saved-change'));
}

export function subscribeSaved(sync: () => void) {
  sync();
  window.addEventListener('storage', sync);
  window.addEventListener('ke-saved-change', sync);
  return () => {
    window.removeEventListener('storage', sync);
    window.removeEventListener('ke-saved-change', sync);
  };
}

export type SyncResult = 'local' | 'guest' | 'confirmed' | 'unconfirmed';
const pending = new Map<string, Promise<SyncResult>>();

/** A second toggle or Undo must reach the account after the first write for this guide. */
export async function syncAccountSave(id: string, method: 'PUT' | 'DELETE'): Promise<SyncResult> {
  if (!community.enabled) return 'local';
  const previous = pending.get(id);
  const request = (async (): Promise<SyncResult> => {
    if (previous) await previous;
    try {
      const response = await fetch('/api/saved/' + encodeURIComponent(id), {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (response.status === 401) return 'guest';
      return response.ok ? 'confirmed' : 'unconfirmed';
    } catch {
      return 'unconfirmed';
    }
  })();
  pending.set(id, request);
  const result = await request;
  if (pending.get(id) === request) pending.delete(id);
  return result;
}
