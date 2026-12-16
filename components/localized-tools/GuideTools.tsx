import { LOCALIZED_TOOL_SLUGS } from '@/lib/localized-content';
import { ToolSummary } from './ToolSummary';

export function GuideTools({
  tools,
}: {
  tools: { href: string; title: string; description: string }[];
}) {
  return (
    <div>
      {tools.map(({ href, title, description }) => {
        const slug = LOCALIZED_TOOL_SLUGS.find((candidate) => href === '/tools/' + candidate);
        return (
          slug && <ToolSummary key={slug} slug={slug} title={title} description={description} />
        );
      })}
    </div>
  );
}
