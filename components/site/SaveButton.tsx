'use client';

import { useEffect, useState } from 'react';
import { useEdition } from '@/components/localized/Edition';
import { savedCopy } from '@/data/localization/saved';
import type { CategoryId } from '@/lib/taxonomy';
import { track } from '@/lib/analytics';
import { LANGUAGES } from '@/lib/i18n';
import {
  readSaved,
  subscribeSaved,
  syncAccountSave,
  writeSaved,
  type GuideSummary,
  type SyncResult,
} from '@/lib/saved';
import Icon from './Icon';
import styles from './SaveButton.module.css';

export default function SaveButton({
  id,
  slug,
  title,
  category,
  categoryId,
}: GuideSummary & { categoryId: CategoryId }) {
  const { locale } = useEdition();
  const t = savedCopy(locale);
  const [saved, setSaved] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [feedback, setFeedback] = useState<{ save: boolean; result: SyncResult } | null>(null);

  useEffect(
    () =>
      subscribeSaved(() => {
        const items = readSaved();
        setSaved(Boolean(items?.some((item) => item.id === id)));
        setStorageError(!items);
        setFeedback(null);
      }),
    [id],
  );

  function toggle() {
    const items = readSaved();
    if (!items) return setStorageError(true);
    const save = !items.some((item) => item.id === id);
    try {
      writeSaved(
        save
          ? [...items, { id, slug, title, category, savedAt: new Date().toISOString() }]
          : items.filter((item) => item.id !== id),
      );
    } catch {
      return setStorageError(true);
    }
    track(save ? 'guide_save' : 'guide_unsave', { content_id: id, category: categoryId });
    const change = { save, result: 'local' } as const;
    setFeedback(change);
    void syncAccountSave(id, save ? 'PUT' : 'DELETE').then(({ result }) => {
      setFeedback((current) => (current === change ? { save, result } : current));
    });
  }

  const confirmed = feedback?.result === 'confirmed';
  const message = feedback?.save
    ? t(confirmed ? 'savedBoth' : 'savedHere')
    : t(confirmed ? 'removedBoth' : 'removedHere');

  return (
    <div className={`save-action ${styles.action}`} lang={LANGUAGES[locale].tag}>
      <button type="button" className="action-button" onClick={toggle} aria-pressed={saved}>
        <Icon name={saved ? 'check' : 'bookmark'} />
        {saved ? t('saved') : t('save')}
      </button>
      <span role="status" className={styles.feedback}>
        {storageError ? t('storageError') : feedback && message}
        {!storageError && feedback?.result === 'unconfirmed' && ` ${t('syncFailed')}`}
      </span>
    </div>
  );
}
