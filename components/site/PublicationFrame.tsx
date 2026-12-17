import { ReadingLanguage } from '@/components/localized/Reading';
import ConsentManager from './ConsentManager';
import { EditionAd } from './AdSlot';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { EditionProvider } from '@/components/localized/Edition';
import { getEditionRoutes, isLocalizationPreview } from '@/lib/localized-content';
import type { Locale } from '@/lib/i18n';

export default function PublicationFrame({
  locale,
  children,
  errorPage = false,
}: {
  locale: Locale;
  children: React.ReactNode;
  errorPage?: boolean;
}) {
  return (
    <EditionProvider locale={locale} routes={getEditionRoutes()}>
      <Header />
      <main id="main-content" className="site-main" tabIndex={-1}>
        {locale === 'en' && <ReadingLanguage />}
        {children}
        {!errorPage && !isLocalizationPreview() && <EditionAd />}
      </main>
      <Footer cookieSettings={!errorPage} />
      {!errorPage && <ConsentManager />}
    </EditionProvider>
  );
}
