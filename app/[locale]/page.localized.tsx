import { notFound } from 'next/navigation';
import LocalizedHome from '@/components/localized/LocalizedHome';
import { uiCopy } from '@/data/localization/ui';
import { isLocalizedLocale } from '@/lib/i18n';
import { localizedMetadata } from '@/lib/localized-seo';
import PublicationFrame from '@/components/site/PublicationFrame';

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocalizedLocale(locale)) notFound();
  const copy = uiCopy[locale];
  return localizedMetadata({ locale, sitePath: '/', title: copy.headline, description: copy.intro });
}

export default async function Home({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocalizedLocale(locale)) notFound();
  return <PublicationFrame locale={locale}><LocalizedHome locale={locale} /></PublicationFrame>;
}
