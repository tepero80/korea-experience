import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import '../globals.css';
import 'leaflet/dist/leaflet.css';
import '../editorial.css';
import '../experience.css';
import './korean-typography.css';
import { LANGUAGES, isLocalizedLocale } from '@/lib/i18n';
import { getLocalizationLocales, isLocalizationPreview, verifyLocalizationReleaseHistory } from '@/lib/localized-content';
import { SITE_CONFIG } from '@/lib/constants';
import ProductionServices from '@/components/site/ProductionServices';

export const dynamicParams = false;

export function generateStaticParams() {
  verifyLocalizationReleaseHistory();
  return getLocalizationLocales().map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  icons: { icon: '/favicon.ico' },
  robots: { index: !isLocalizationPreview(), follow: !isLocalizationPreview() },
};

export default async function LocalizedLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocalizedLocale(locale) || !(getLocalizationLocales() as readonly string[]).includes(locale)) notFound();
  return (
    <html lang={LANGUAGES[locale].tag} data-scroll-behavior="smooth">
      {locale === 'ko' && <head>
        <link rel="stylesheet" href="/fonts/pretendard/pretendardvariable-dynamic-subset.css" />
      </head>}
      <body>
        {children}
        {!isLocalizationPreview() && <ProductionServices />}
      </body>
    </html>
  );
}
