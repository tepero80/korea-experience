import { notFound } from 'next/navigation';
import LocalizedTool from '@/components/localized-tools/LocalizedTool';
import { localizedToolMetadata } from '@/components/localized-tools/labels';
import { isLocalizedLocale } from '@/lib/i18n';
import { LOCALIZED_TOOL_SLUGS } from '@/lib/localized-content';
import { localizedMetadata } from '@/lib/localized-seo';
import PublicationFrame from '@/components/site/PublicationFrame';

type Params = Promise<{ locale: string; slug: string }>;
export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALIZED_TOOL_SLUGS.map((slug) => ({ slug }));
}

async function toolParams(params: Params) {
  const { locale, slug: candidate } = await params;
  const slug = LOCALIZED_TOOL_SLUGS.find((tool) => tool === candidate);
  if (!isLocalizedLocale(locale) || !slug) notFound();
  return { locale, slug, sitePath: `/tools/${slug}` };
}

export async function generateMetadata({ params }: { params: Params }) {
  const { locale, slug, sitePath } = await toolParams(params);
  const { title, description } = localizedToolMetadata(locale, slug);
  return localizedMetadata({ locale, sitePath, title, description });
}

export default async function Tool({ params }: { params: Params }) {
  const { locale, slug } = await toolParams(params);
  return <PublicationFrame locale={locale}><LocalizedTool locale={locale} slug={slug} /></PublicationFrame>;
}
