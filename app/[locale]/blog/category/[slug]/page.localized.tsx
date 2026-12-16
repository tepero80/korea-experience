import { notFound } from 'next/navigation';
import LocalizedLibrary from '@/components/localized/LocalizedLibrary';
import { homeCategories } from '@/data/localization/home';
import { libraryCopy } from '@/data/localization/library';
import { isLocalizedLocale } from '@/lib/i18n';
import { localizedMetadata } from '@/lib/localized-seo';
import { categoryById, TRAVEL_CATEGORIES } from '@/lib/taxonomy';
import PublicationFrame from '@/components/site/PublicationFrame';

type Params = Promise<{ locale: string; slug: string }>;
export const dynamicParams = false;

export function generateStaticParams() {
  return TRAVEL_CATEGORIES.map(({ slug }) => ({ slug }));
}

async function topicParams(params: Params) {
  const { locale, slug } = await params;
  const category = categoryById(slug);
  if (!isLocalizedLocale(locale) || !category) notFound();
  return { locale, category: category.slug, sitePath: `/blog/category/${slug}` };
}

export async function generateMetadata({ params }: { params: Params }) {
  const { locale, category, sitePath } = await topicParams(params);
  return localizedMetadata({
    locale,
    sitePath,
    title: homeCategories[category].title[locale],
    description: libraryCopy(locale)(category),
  });
}

export default async function Topic({ params }: { params: Params }) {
  const { locale, category } = await topicParams(params);
  return (
    <PublicationFrame locale={locale}>
      <LocalizedLibrary locale={locale} category={category} />
    </PublicationFrame>
  );
}
