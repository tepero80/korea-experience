import ToolSchema from '@/components/culture/ToolSchema';
import { toolMetadata } from '@/lib/seo';
import { toolPreviewFor } from '@/lib/tool-preview';

const tool = toolPreviewFor('convenience-store-meals')!;
export const metadata = toolMetadata(tool);

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToolSchema tool={tool} />
      {children}
    </>
  );
}
