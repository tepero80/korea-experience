'use client';
import { EditionLink } from '@/components/localized/Edition';
import { track } from '@/lib/analytics';
export default function TrackedLink({
  href,
  from,
  to,
  relation,
  children,
}: {
  href: string;
  from: string;
  to: string;
  relation: string;
  children: React.ReactNode;
}) {
  return (
    <EditionLink
      href={href}
      onClick={() => track('related_guide_click', { content_id: from, target_id: to, relation })}
    >
      {children}
    </EditionLink>
  );
}
