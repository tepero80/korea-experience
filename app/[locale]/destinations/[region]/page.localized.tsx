import { notFound } from 'next/navigation';
import { LocalizedDestination } from '@/components/localized/LocalizedDestinations';
import { destinationCopy } from '@/data/localization/destinations';
import { getDestinations } from '@/lib/destinations';
import { isLocalizedLocale } from '@/lib/i18n';
import { LOCALIZED_REGIONS } from '@/lib/localized-content';
import { localizedMetadata } from '@/lib/localized-seo';
import { mediaFor } from '@/lib/media';
import PublicationFrame from '@/components/site/PublicationFrame';

type Params = Promise<{ locale: string; region: string }>;
export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALIZED_REGIONS.map((region) => ({ region }));
}

async function destinationParams(params: Params) {
  const { locale, region: candidate } = await params;
  const region = LOCALIZED_REGIONS.find((region) => region === candidate);
  if (!isLocalizedLocale(locale) || !region) notFound();
  return { locale, region, sitePath: `/destinations/${region}` };
}

export async function generateMetadata({ params }: { params: Params }) {
  const { locale, region, sitePath } = await destinationParams(params);
  const copy = destinationCopy[region][locale];
  const destination = getDestinations().find((entry) => entry.id === region);
  const image = mediaFor(destination?.coverMediaId)?.src;
  return localizedMetadata({ locale, sitePath, title: copy.name, description: copy.intro, image });
}

export default async function Destination({ params }: { params: Params }) {
  const { locale, region } = await destinationParams(params);
  return <PublicationFrame locale={locale}><LocalizedDestination locale={locale} region={region} /></PublicationFrame>;
}
