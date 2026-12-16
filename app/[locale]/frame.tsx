import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { EditionProvider } from '@/components/localized/Edition';
import { getEditionRoutes } from '@/lib/localized-content';
import type { LocalizedLocale } from '@/lib/i18n';

export default function LocalizedFrame({ locale, children }: {
  locale: LocalizedLocale;
  children: React.ReactNode;
}) {
  return (
    <EditionProvider locale={locale} routes={getEditionRoutes()}>
      <Header />
      <main id="main-content" className="site-main" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </EditionProvider>
  );
}
