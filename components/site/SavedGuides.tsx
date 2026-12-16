'use client';

import { useEffect, useMemo, useState } from 'react';
import { EditionLink, useEdition } from '@/components/localized/Edition';
import community from '@/data/community-config.json';
import { navCopy } from '@/data/localization/navigation';
import { savedCopy } from '@/data/localization/saved';
import { accountPath, LANGUAGES } from '@/lib/i18n';
import {
  mergeAccountSaves,
  readSaved,
  subscribeSaved,
  syncAccountSave,
  writeSaved,
  type GuideSummary,
  type SavedGuide,
  type SyncResult,
} from '@/lib/saved';
import styles from './SavedGuides.module.css';

type Account = {
  status: 'loading' | 'member' | 'guest' | 'unavailable';
  ids: string[];
};
type Change = {
  item: SavedGuide;
  local: boolean;
  restore: boolean;
  result: SyncResult | 'pending';
};
const initialAccount: Account = { status: community.enabled ? 'loading' : 'unavailable', ids: [] };

async function loadAccount(signal: AbortSignal): Promise<Account> {
  const response = await fetch('/api/saved', { signal, cache: 'no-store' });
  if (response.status === 401) return { status: 'guest', ids: [] };
  if (!response.ok) throw new Error();
  const data = await response.json();
  if (!Array.isArray(data.items)) throw new Error();
  return { status: 'member', ids: data.items.map((item: { guide_id: string }) => item?.guide_id) };
}

export default function SavedGuides({ titles = {} }: { titles?: Record<string, string> }) {
  const { locale, link } = useEdition();
  const t = savedCopy(locale);
  const nav = navCopy(locale);
  const [local, setLocal] = useState<SavedGuide[] | null>([]);
  const [catalog, setCatalog] = useState<GuideSummary[] | null>();
  const [account, setAccount] = useState<Account>(initialAccount);
  const [changes, setChanges] = useState<Change[]>([]);
  const [writeFailed, setWriteFailed] = useState(false);

  useEffect(() => subscribeSaved(() => setLocal(readSaved())), []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void fetch('/content-catalog.json', { signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const guides = await response.json();
        if (!Array.isArray(guides)) throw new Error();
        if (!signal.aborted) setCatalog(guides);
      })
      .catch(() => {
        if (!signal.aborted) setCatalog(null);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!community.enabled) return;
    let controller: AbortController;
    function refresh() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      setAccount(initialAccount);
      setChanges([]);
      void loadAccount(signal)
        .catch((): Account => ({ status: 'unavailable', ids: [] }))
        .then((snapshot) => {
          if (!signal.aborted)
            setAccount((current) => (current.status === 'loading' ? snapshot : current));
        });
    }
    function onShow(event: PageTransitionEvent) {
      if (event.persisted) {
        setLocal(readSaved());
        refresh();
      }
    }
    refresh();
    window.addEventListener('pageshow', onShow);
    return () => {
      controller.abort();
      window.removeEventListener('pageshow', onShow);
    };
  }, []);

  // A late account snapshot cannot undo a newer edit. Account-only rows stay in memory.
  const accountIds = new Set(account.ids);
  for (const change of changes) {
    if (change.restore && change.result === 'confirmed') accountIds.add(change.item.id);
    else if (change.local || change.result !== 'unconfirmed') accountIds.delete(change.item.id);
  }
  const localIds = new Set(local?.map((item) => item.id));
  const loadingDetails = catalog === undefined && accountIds.size > 0;
  const guides = useMemo(() => new Map(catalog?.map((guide) => [guide.id, guide])), [catalog]);
  const items = loadingDetails
    ? (local ?? [])
    : mergeAccountSaves(local ?? [], [...accountIds], guides, '');

  function titleFor(item: SavedGuide) {
    const current = guides.get(item.id);
    const slug = current?.slug ?? item.slug;
    if ((current || !catalog) && Object.hasOwn(titles, slug)) return titles[slug];
    return current?.title ?? (item.unavailable ? t('retiredTitle') : item.title);
  }

  function edit(item: SavedGuide, restore: boolean) {
    const browser = readSaved();
    if (!browser) return setWriteFailed(true);
    const local = restore || browser.some((entry) => entry.id === item.id);
    if (local) {
      try {
        const next = browser.filter((entry) => entry.id !== item.id);
        if (restore) next.push({ ...item, savedAt: item.savedAt || new Date().toISOString() });
        writeSaved(next);
      } catch {
        return setWriteFailed(true);
      }
    }
    setWriteFailed(false);
    const pending: Change = { item, restore, local, result: 'pending' };
    setChanges((previous) => [pending, ...previous.filter((change) => change.item.id !== item.id)]);
    // Undoing a browser-only removal must not upload an older guest save to a new account.
    const operation =
      account.status === 'member' && !account.ids.includes(item.id)
        ? Promise.resolve('local' as const)
        : syncAccountSave(item.id, restore ? 'PUT' : 'DELETE');
    void operation.then((result) => {
      if (result === 'guest') setAccount({ status: 'guest', ids: [] });
      setChanges((previous) => {
        if (!previous.includes(pending)) return previous;
        return previous.map((change) => (change === pending ? { ...change, result } : change));
      });
    });
  }

  const latest = changes[0];
  const accountOnlyFailure =
    latest && !latest.local && ['unconfirmed', 'guest'].includes(latest.result);
  function feedback({ local, restore, result }: Change) {
    if (restore) {
      if (result === 'unconfirmed') return t('restoreFailed');
      return t(result === 'confirmed' ? 'savedBoth' : 'restoredHere');
    }
    if (result === 'confirmed') return t(local ? 'removedBoth' : 'removedAccount');
    if (!local) return t(result === 'pending' ? 'removing' : 'syncFailed');
    return t('removedHere') + (result === 'unconfirmed' ? ' ' + t('syncFailed') : '');
  }

  return (
    <div className={`wrap library-page ${styles.page}`} lang={LANGUAGES[locale].tag}>
      <div className="page-intro">
        <h1 className="section-title">{nav('saved')}</h1>
        <p>{t('storage')}</p>
      </div>
      <section
        id="account"
        tabIndex={-1}
        className={styles.account}
        aria-labelledby="account-heading"
      >
        <div>
          <h2 id="account-heading">{nav('account')}</h2>
          <p role="status">{t(loadingDetails ? 'loading' : account.status)}</p>
          <p>{t('history')}</p>
        </div>
        <a className="button button-dark" href={accountPath(locale)} hrefLang="en">
          {t('manage')} ({nav('english')})
        </a>
      </section>
      <div className={styles.actions}>
        <EditionLink href="/tools/itinerary" className="text-link">
          {t('board')} ↗
        </EditionLink>
        <EditionLink href="/blog" className="text-link">
          {t('explore')} ↗
        </EditionLink>
      </div>
      {catalog === null && <p role="status">{t('catalogError')}</p>}
      {(!local || writeFailed) && <p role="alert">{t('storageError')}</p>}
      <div className={latest ? styles.confirmation : undefined}>
        <p role="status">
          {latest && (
            <>
              <strong>{titleFor(latest.item)}</strong> <span>{feedback(latest)}</span>
            </>
          )}
        </p>
        {latest && !latest.restore && !accountOnlyFailure && (
          <button
            type="button"
            className="action-button"
            autoFocus
            onClick={() => edit(latest.item, true)}
          >
            {t('undo')}
          </button>
        )}
      </div>
      {items.length === 0 ? (
        account.status !== 'loading' &&
        !loadingDetails &&
        local && <p className={styles.empty}>{t('empty')}</p>
      ) : (
        <ul className={`saved-list ${styles.list}`}>
          {items.map((item, index) => {
            const current = guides.get(item.id);
            const path = `/blog/${current?.slug ?? item.slug}`;
            const available = catalog ? Boolean(current) : !item.unavailable;
            const english = link(path).englishFallback;
            const titleId = `saved-title-${index}`;
            return (
              <li key={item.id}>
                <div>
                  <p className={styles.origin}>
                    {localIds.has(item.id) && t('browser')}
                    {localIds.has(item.id) && accountIds.has(item.id) && ' · '}
                    {accountIds.has(item.id) && nav('account')}
                  </p>
                  {available ? (
                    <h2 id={titleId}>
                      <EditionLink href={path} prefetch={false}>
                        <span lang={english ? 'en' : undefined}>{titleFor(item)}</span>
                        {english && <small> ({nav('english')})</small>} ↗
                      </EditionLink>
                    </h2>
                  ) : (
                    <>
                      <h2 id={titleId} lang={item.unavailable ? undefined : 'en'}>
                        {titleFor(item)}
                      </h2>
                      {catalog && <p>{t('retired')}</p>}
                      <EditionLink href="/blog" className="text-link">
                        {t('alternative')}
                      </EditionLink>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  className="action-button"
                  aria-describedby={titleId}
                  autoFocus={latest?.restore && latest.item.id === item.id}
                  onClick={() => edit(item, false)}
                >
                  {t('remove')}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
