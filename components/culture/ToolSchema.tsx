import { SITE_CONFIG } from '@/lib/constants';
import { generateWebApplicationSchema, generateBreadcrumbSchema } from '@/lib/schema';
import { jsonLd } from '@/lib/seo';
import { toolPreviewImage, type ToolPreview } from '@/lib/tool-preview';

export default function ToolSchema({ tool }: { tool: ToolPreview }) {
  const url = SITE_CONFIG.url + tool.href;
  const application = generateWebApplicationSchema({
    name: tool.title,
    description: tool.description,
    url,
    imageUrl: SITE_CONFIG.url + toolPreviewImage(tool),
  });
  const trail = generateBreadcrumbSchema([
    { name: 'Home', item: SITE_CONFIG.url },
    { name: 'Tools', item: SITE_CONFIG.url + '/tools' },
    { name: tool.title, item: url },
  ]);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(application) }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(trail) }} />
    </>
  );
}
