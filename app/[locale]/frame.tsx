import LocalizedHeader, { LocalizedFooter } from '@/components/localized/LocalizedHeader';
import type { LocalizedLocale } from '@/lib/i18n';

export default function LocalizedFrame({ locale, path, children }: {
  locale: LocalizedLocale;
  path: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <LocalizedHeader locale={locale} path={path} />
      <main id="main-content" className="site-main" tabIndex={-1}>
        {children}
      </main>
      <LocalizedFooter locale={locale} />
    </>
  );
}
