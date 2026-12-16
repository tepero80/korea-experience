import { ReadingLanguage } from '@/components/localized/Reading';
import ConsentManager from './ConsentManager';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { EditionProvider } from '@/components/localized/Edition';
import { getEditionRoutes } from '@/lib/localized-content';
import type { Locale } from '@/lib/i18n';

export default function PublicationFrame({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return (
    <EditionProvider locale={locale} routes={getEditionRoutes()}>
      <Header />
      <main id="main-content" className="site-main" tabIndex={-1}>
        {locale === 'en' && <ReadingLanguage />}
        {children}
      </main>
      <Footer cookieSettings={locale === 'en'} />
      {locale === 'en' && <ConsentManager />}
    </EditionProvider>
  );
}
