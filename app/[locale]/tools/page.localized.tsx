import { notFound } from 'next/navigation';
import ToolDirectory from '@/components/localized-tools/ToolDirectory';
import { plannerCopy } from '@/data/localization/tools';
import { isLocalizedLocale } from '@/lib/i18n';
import { localizedMetadata } from '@/lib/localized-seo';
import PublicationFrame from '@/components/site/PublicationFrame';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocalizedLocale(locale)) notFound();
  const t = plannerCopy(locale);
  return localizedMetadata({
    locale,
    sitePath: '/tools',
    title: t('title'),
    description: t('description'),
  });
}

export default async function Tools({ params }: Props) {
  const { locale } = await params;
  if (!isLocalizedLocale(locale)) notFound();
  return (
    <PublicationFrame locale={locale}>
      <ToolDirectory locale={locale} />
    </PublicationFrame>
  );
}
