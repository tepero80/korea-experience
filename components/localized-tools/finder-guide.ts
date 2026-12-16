import type { Locale } from '@/lib/i18n';
import type { LocalizedGuide } from '@/lib/localized-content';

export function finderGuideText(
  locale: Locale,
  source: { title: string; answer: string },
  translation: Pick<LocalizedGuide, 'title' | 'excerpt' | 'status'> | null,
  preview: boolean,
) {
  return {
    native: locale === 'en' || Boolean(translation),
    title: translation?.title ?? source.title,
    answer: translation?.excerpt ?? source.answer,
    canShare: !translation || (!preview && translation.status === 'approved'),
  };
}
