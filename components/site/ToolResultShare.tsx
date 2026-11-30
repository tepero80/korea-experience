'use client';
import type { Locale } from '@/lib/i18n';
import { resultShareCopy } from '@/components/localized-tools/share-copy';
import ShareActions from './ShareActions';
export default function ToolResultShare({
  slug,
  title,
  summary,
  facts,
  url,
  checkedAt,
  locale = 'en',
}: {
  slug: string;
  title: string;
  summary: string;
  facts: string[];
  url?: string;
  checkedAt?: string;
  locale?: Locale;
}) {
  return (
    <ShareActions
      kind="result"
      id={'result-' + slug}
      title={title}
      summary={summary}
      facts={facts}
      category={resultShareCopy(locale)('shareCategory')}
      locale={locale}
      url={url || 'https://koreaexperience.com/tools/' + slug}
      checkedAt={checkedAt}
    />
  );
}
