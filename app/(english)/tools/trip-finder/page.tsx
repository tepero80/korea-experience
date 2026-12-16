import FinderPage from '@/components/localized-tools/FinderPage';
import { toolMetadata } from '@/lib/seo';
import { toolPreviewFor } from '@/lib/tool-preview';

export const metadata = toolMetadata(toolPreviewFor('trip-finder')!);

export default function TripFinderPage() {
  return <FinderPage locale="en" />;
}
