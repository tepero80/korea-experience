import ToolDirectory from '@/components/localized-tools/ToolDirectory';
import { toolMetadata } from '@/lib/seo';
import { TOOLKIT_PREVIEW } from '@/lib/tool-preview';

export const metadata = toolMetadata(TOOLKIT_PREVIEW);

export default function Tools() {
  return <ToolDirectory locale="en" />;
}
