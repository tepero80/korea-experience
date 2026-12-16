'use client';

import { EditionLink, useEdition } from '@/components/localized/Edition';
import { LANGUAGES } from '@/lib/i18n';
import type { LocalizedToolSlug } from '@/lib/localized-content';
import { localizedToolMetadata } from './labels';

export function ToolSummary({
  slug,
  title,
  description,
}: {
  slug: LocalizedToolSlug;
  title: string;
  description: string;
}) {
  const { locale } = useEdition();
  const copy = locale === 'en' ? { title, description } : localizedToolMetadata(locale, slug);
  return (
    <EditionLink lang={LANGUAGES[locale].tag} href={'/tools/' + slug}>
      <strong>{copy.title} ↗</strong>
      <span>{copy.description}</span>
    </EditionLink>
  );
}
