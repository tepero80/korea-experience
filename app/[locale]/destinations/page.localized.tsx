import { notFound } from 'next/navigation';
import { LocalizedDestinations } from '@/components/localized/LocalizedDestinations';
import { uiCopy } from '@/data/localization/ui';
import { isLocalizedLocale } from '@/lib/i18n';
import { localizedMetadata } from '@/lib/localized-seo';
import LocalizedFrame from '../frame';

type Params = Promise<{ locale: string }>;
const sitePath = '/destinations';

export async function generateMetadata({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocalizedLocale(locale)) notFound();
  const copy = uiCopy[locale];
  return localizedMetadata({ locale, sitePath, title: copy.destinations, description: copy.destinationIntro });
}

export default async function Destinations({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocalizedLocale(locale)) notFound();
  return <LocalizedFrame locale={locale} path={sitePath}><LocalizedDestinations locale={locale} /></LocalizedFrame>;
}
