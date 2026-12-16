import { notFound } from 'next/navigation';
import LocalizedLibrary from '@/components/localized/LocalizedLibrary';
import { libraryCopy } from '@/data/localization/library';
import { isLocalizedLocale } from '@/lib/i18n';
import { localizedMetadata } from '@/lib/localized-seo';
import PublicationFrame from '@/components/site/PublicationFrame';

type Params = Promise<{ locale: string }>;
const sitePath = '/blog';

export async function generateMetadata({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocalizedLocale(locale)) notFound();
  const t = libraryCopy(locale);
  return localizedMetadata({ locale, sitePath, title: t('title'), description: t('intro') });
}

export default async function Guides({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocalizedLocale(locale)) notFound();
  return (
    <PublicationFrame locale={locale}>
      <LocalizedLibrary locale={locale} />
    </PublicationFrame>
  );
}
