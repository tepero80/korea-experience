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

export function ExploreToolsWithArrow() {
  return (
    <EditionLink
      href="/tools"
      className="inline-block px-6 py-3 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg hover:from-amber-700 hover:to-orange-700 transition-colors font-medium"
    >
      <ControlText name="allTools" /> →
    </EditionLink>
  );
}

export function ExploreTools() {
  return (
    <EditionLink
      href="/tools"
      className="inline-block bg-gradient-to-r from-amber-600 to-orange-600 text-white font-semibold py-3 px-8 rounded-lg hover:opacity-90 transition-opacity"
    >
      <ControlText name="allTools" />
    </EditionLink>
  );
}

export function BackToTools() {
  return (
    <EditionLink
      href="/tools"
      className="inline-flex items-center gap-2 text-white/90 hover:text-white mb-6 transition-colors"
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
      </svg>
      <ControlText name="backTools" />
    </EditionLink>
  );
}
