import './globals.css';
import './editorial.css';
import './experience.css';
import PublicationFrame from '@/components/site/PublicationFrame';
import NotFound from './(english)/not-found';

export const metadata = { title: 'Page not found', robots: { index: false, follow: true } };

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body>
        <PublicationFrame locale="en" errorPage>
          <NotFound />
        </PublicationFrame>
      </body>
    </html>
  );
}
