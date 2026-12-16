import { notFound } from 'next/navigation';
import SavedGuides from '@/components/site/SavedGuides';
import { navCopy } from '@/data/localization/navigation';
import { isLocalizedLocale } from '@/lib/i18n';
import { getLocalizedGuides } from '@/lib/localized-content';
import { localizedMetadata } from '@/lib/localized-seo';
import PublicationFrame from '@/components/site/PublicationFrame';

type Params = Promise<{ locale: string }>;
const sitePath = '/saved';

export async function generateMetadata({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocalizedLocale(locale)) notFound();
  return localizedMetadata({ locale, sitePath, title: navCopy(locale)('saved'), index: false });
}

export default async function Saved({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocalizedLocale(locale)) notFound();
  const titles = Object.fromEntries(
    getLocalizedGuides(locale).map(({ slug, title }) => [slug, title]),
  );
  return (
    <PublicationFrame locale={locale}>
      <SavedGuides titles={titles} />
    </PublicationFrame>
  );
}
