import EnglishLayout from './(english)/layout';
import NotFound from './(english)/not-found';

export const metadata = { title: 'Page not found', robots: { index: false, follow: true } };

export default function GlobalNotFound() {
  return (
    <EnglishLayout><NotFound /></EnglishLayout>
  );
}
