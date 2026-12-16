import { notFound } from 'next/navigation';
import LocalizedGuide from '@/components/localized/LocalizedGuide';
import { isLocalizedLocale, type LocalizedLocale } from '@/lib/i18n';
import { getLocalizedGuide, getLocalizedGuideSlugs, getLocalizedLink, getPendingGuide } from '@/lib/localized-content';
import { localizedMetadata } from '@/lib/localized-seo';
import { guidePreviewImage } from '@/lib/seo';
import PublicationFrame from '@/components/site/PublicationFrame';

type Params = Promise<{ locale: string; slug: string }>;
export const dynamicParams = false;

const pendingCopy = {
  ko: ['번역을 업데이트하고 있습니다', '영어 원문 보기'],
  ja: ['翻訳を更新しています', '英語の原文を読む'],
  'zh-hans': ['译文正在更新', '阅读英文原文'],
  'zh-hant': ['譯文正在更新', '閱讀英文原文'],
  vi: ['Bản dịch đang được cập nhật', 'Đọc bản tiếng Anh'],
  id: ['Terjemahan sedang diperbarui', 'Baca versi bahasa Inggris'],
  th: ['กำลังอัปเดตคำแปล', 'อ่านฉบับภาษาอังกฤษ'],
} satisfies Record<LocalizedLocale, readonly [string, string]>;

export function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocalizedLocale(params.locale)) return [];
  return getLocalizedGuideSlugs(params.locale).map((slug) => ({ slug }));
}

async function guideParams(params: Params) {
  const { locale, slug } = await params;
  if (!isLocalizedLocale(locale)) notFound();
  const guide = getLocalizedGuide(locale, slug);
  const pending = !guide && getPendingGuide(locale, slug);
  if (!guide && !pending) notFound();
  return { locale, guide, pending, sitePath: `/blog/${slug}` };
}

export async function generateMetadata({ params }: { params: Params }) {
  const { locale, guide, sitePath } = await guideParams(params);
  return guide ? localizedMetadata({ locale, sitePath, title: guide.title, description: guide.excerpt, image: guidePreviewImage(guide.post) }) :
    localizedMetadata({ locale, sitePath, title: pendingCopy[locale][0], index: false });
}

export default async function Guide({ params }: { params: Params }) {
  const { locale, guide, sitePath } = await guideParams(params);
  return (
    <PublicationFrame locale={locale}>
      {guide ? <LocalizedGuide guide={guide} /> : (
        <div className="wrap document-page">
          <h1>{pendingCopy[locale][0]}</h1>
          <a href={getLocalizedLink(locale, sitePath).href} hrefLang="en">{pendingCopy[locale][1]}</a>
        </div>
      )}
    </PublicationFrame>
  );
}
