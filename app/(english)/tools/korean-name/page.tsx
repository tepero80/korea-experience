'use client';

import { useState } from 'react';
import { EditionLink } from '@/components/localized/Edition';
import { ControlText } from '@/components/localized/Reading';
import ToolLayout, { ExploreTools } from '@/components/ToolLayout';
import CultureCard from '@/components/culture/CultureCard';
import { drawNames, type NameStyle } from './draw';

export default function KoreanNameGeneratorPage() {
  const [style, setStyle] = useState<NameStyle>('any');
  const [names, setNames] = useState<ReturnType<typeof drawNames>>([]);
  const [index, setIndex] = useState(0);
  const selected = names[index];

  function generate() {
    setNames(drawNames(style));
    setIndex(0);
  }

  return (
    <ToolLayout
      title="Korean Name Generator"
      description="Pick a name in Hangul and make a Korean business card. No real name or sign-up needed."
      emoji="✒️"
    >
      <div className="space-y-6">
        {!selected ? (
          <>
            <fieldset>
              <legend className="mb-3 text-xl font-bold">Which given names would you like?</legend>
              <div className="grid grid-cols-3 gap-2">
                {(['any', 'male', 'female'] as const).map((value) => (
                  <button
                    type="button"
                    key={value}
                    aria-pressed={style === value}
                    onClick={() => setStyle(value)}
                    className="min-h-12 rounded-lg border-2 border-gray-200 px-2 py-3 font-bold aria-pressed:border-amber-600 aria-pressed:bg-amber-100 aria-pressed:text-amber-700"
                  >
                    {value === 'any' ? 'Any' : value === 'male' ? 'Male' : 'Female'}
                  </button>
                ))}
              </div>
            </fieldset>
            <button
              type="button"
              onClick={generate}
              className="w-full rounded-xl bg-amber-600 px-4 py-4 text-lg font-bold text-white"
            >
              Generate Korean names
            </button>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-bold" aria-live="polite">
              <span lang="ko">
                {selected.surname.korean}
                {selected.givenName.korean}
              </span>
              {' · '}
              {selected.surname.romanized} {selected.givenName.romanized}
            </h2>
            <CultureCard slug="korean-name" result={selected} />
            <div>
              <h3 className="mb-2 text-xl font-bold">How to read this name</h3>
              <p>
                The family name comes first, <span lang="ko">{selected.surname.korean}</span> (
                {selected.surname.romanized}). The given name is{' '}
                <span lang="ko">{selected.givenName.korean}</span> ({selected.givenName.romanized}).
              </p>
              <p className="mt-2">
                The words on the card are a creative interpretation. A name’s meaning can vary with
                the characters chosen for it.
              </p>
            </div>
            <fieldset>
              <legend className="mb-3 text-xl font-bold">Pick a different card</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {names.map(({ surname, givenName }, i) => (
                  <button
                    type="button"
                    key={givenName.korean}
                    onClick={() => setIndex(i)}
                    aria-pressed={index === i}
                    className="rounded-lg border-2 border-gray-200 p-3 text-left aria-pressed:border-amber-600 aria-pressed:bg-amber-100"
                  >
                    <span className="block text-xl font-bold text-amber-700" lang="ko">
                      {surname.korean}
                      {givenName.korean}
                    </span>
                    <span className="block font-semibold">
                      {surname.romanized} {givenName.romanized}
                    </span>
                    <span className="text-sm text-gray-600">{givenName.meaning}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={generate}
                className="rounded-lg bg-amber-600 px-4 py-3 font-bold text-white"
              >
                Draw six more
              </button>
              <button
                type="button"
                onClick={() => setNames([])}
                className="rounded-lg bg-gray-100 px-4 py-3 font-bold"
              >
                Try again
              </button>
            </div>
          </>
        )}
        <p className="border-t pt-5 text-gray-700">
          Each draw pairs six given names with randomly chosen family names. These are playful
          suggestions for your card.
        </p>
        <div className="flex flex-wrap items-center gap-5">
          <ExploreTools />
          <EditionLink href="/blog" className="font-bold text-amber-700 underline">
            <ControlText name="readGuides" />
          </EditionLink>
        </div>
      </div>
    </ToolLayout>
  );
}
