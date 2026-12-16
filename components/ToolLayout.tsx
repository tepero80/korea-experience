import { EditionLink } from '@/components/localized/Edition';
import { ControlText } from '@/components/localized/Reading';
import type { ReactNode } from 'react';

interface ToolLayoutProps {
  children: ReactNode;
  title: string;
  description: string;
  emoji: string;
}

export default function ToolLayout({ children, title, description, emoji }: ToolLayoutProps) {
  return (
    <div className="archive-tool min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <EditionLink
          href="/tools"
          className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-amber-700 hover:underline"
        >
          <svg
            aria-hidden="true"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          <ControlText name="backTools" />
        </EditionLink>
        <div className="archive-paper">
          <header className="archive-heading">
            <span aria-hidden="true" className="text-2xl">
              {emoji}
            </span>
            <h1>{title}</h1>
            <p>{description}</p>
          </header>
          <div className="p-4 sm:p-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
