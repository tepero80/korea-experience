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

export type SyncResult = 'local' | 'guest' | 'confirmed' | 'unconfirmed';
export type SaveReceipt = { result: SyncResult; session?: string; removed?: boolean };
const sessionEvent = 'ke-account-change';
const syncEvent = 'ke-saved-refresh';
const pending = new Map<string, Promise<SaveReceipt>>();
let generation = 0;
let watching = false;

function invalidateSession() {
  generation++;
  pending.clear();
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(sessionEvent));
}

// The account service announces sign-out/deletion without sending account data.
// Keep the listener across client navigations, including gaps between mounted lists.
function watchSession() {
  if (watching || typeof window === 'undefined') return;
  watching = true;
  window.addEventListener('storage', ({ key }) => {
    if (key === sessionEvent || key === null) invalidateSession();
    if (key === syncEvent) window.dispatchEvent(new Event(syncEvent));
  });
  try {
    const channel = new BroadcastChannel(sessionEvent);
    channel.onmessage = invalidateSession;
  } catch {
    // The storage event and foreground refresh also work without messaging.
  }
}

export function subscribeSaved(sync: () => void) {
  watchSession();
  sync();
  const stored = (event: StorageEvent) => {
    if (event.key === SAVED_KEY || event.key === null) sync();
  };
  window.addEventListener('storage', stored);
  window.addEventListener('ke-saved-change', sync);
  window.addEventListener(sessionEvent, sync);
  return () => {
    window.removeEventListener('storage', stored);
    window.removeEventListener('ke-saved-change', sync);
    window.removeEventListener(sessionEvent, sync);
  };
}

export function onAccountChange(refresh: () => void) {
  watchSession();
  window.addEventListener(sessionEvent, refresh);
  window.addEventListener(syncEvent, refresh);
  return () => {
    window.removeEventListener(sessionEvent, refresh);
    window.removeEventListener(syncEvent, refresh);
  };
}

export function pendingSaves() {
  return pending.size ? Promise.all(pending.values()) : null;
}

export const savedSessionHeader = 'X-Saved-Session';
const unconfirmed: SaveReceipt = { result: 'unconfirmed' };

/** One chain per guide. Only its original session can complete a queued edit. */
export function syncAccountSave(
  id: string,
  method: 'PUT' | 'DELETE',
  options: { session?: string | null; undo?: Promise<SaveReceipt> } = {},
): Promise<SaveReceipt> {
  if (!community.enabled) return Promise.resolve({ result: 'local' });
  watchSession();
  const stamp = generation;
  const previous = pending.get(id);
  const request = (async (): Promise<SaveReceipt> => {
    const prior = previous && (await previous);
    const removal = options.undo && (await options.undo);
    if (generation !== stamp) return unconfirmed;
    // A missing row, failed DELETE or guest removal is never permission to upload.
    if (removal && !removal.removed) return { result: 'local' };
    if (prior?.result === 'guest') return { result: 'guest' };
    if (prior?.result === 'local' && !prior.session) return { result: 'local' };
    if (prior?.result === 'unconfirmed') return unconfirmed;
    const expected = removal?.session ?? prior?.session ?? options.session;
    if ((prior || removal || options.session !== undefined) && !expected) return unconfirmed;
    if (expected && [options.session, prior?.session].some((s) => s && s !== expected))
      return unconfirmed;

    try {
      const response = await fetch('/api/saved/' + encodeURIComponent(id), {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(expected && { [savedSessionHeader]: expected }),
        },
        body: '{}',
        keepalive: true,
        signal: AbortSignal.timeout(8000),
      });
      if (generation !== stamp) return unconfirmed;
      if (response.status === 409 || (response.status === 401 && options.session)) {
        invalidateSession();
        return response.status === 401 ? { result: 'guest' } : unconfirmed;
      }
      if (response.status === 401) return { result: 'guest' };
      if (!response.ok) return unconfirmed;
      const session = response.headers.get(savedSessionHeader);
      if (!session || (expected && session !== expected)) return unconfirmed;
      const removed = method === 'DELETE' && (await response.json()).removed === true;
      if (generation !== stamp) return unconfirmed;
      // No guide identifiers or session tags go into the cross-tab notice.
      try {
        localStorage.setItem(syncEvent, String(Date.now()));
      } catch {}
      return { result: method === 'DELETE' && !removed ? 'local' : 'confirmed', session, removed };
    } catch {
      return unconfirmed;
    }
  })();
  pending.set(id, request);
  void request.then(() => {
    if (pending.get(id) === request) pending.delete(id);
  });
  return request;
}
