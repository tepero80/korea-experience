import SavedGuides from '@/components/site/SavedGuides';

export const metadata = { title: 'Your saved guides', robots: { index: false, follow: true } };

export default function Saved() {
  return <SavedGuides />;
}
