'use client';

import { useState } from 'react';
import ToolLayout, { ExploreTools } from '@/components/ToolLayout';
import CultureCard from '@/components/culture/CultureCard';
import Quiz from '@/components/culture/Quiz';
import {
  quizQuestions,
  cityResults,
  calculateCityResult,
  type CityResult,
} from '@/lib/korean-city-quiz';

export default function KoreanCityQuizPage() {
  const [result, setResult] = useState<CityResult | null>(null);
  return (
    <ToolLayout
      title="Which Korean City Should You Live In?"
      description="Choose your pace, surroundings and weekend plans. See which place in Korea fits the life you picture."
      emoji="🏙️"
    >
      {!result ? (
        <Quiz
          questions={quizQuestions}
          onComplete={(answers) => setResult(cityResults[calculateCityResult(answers)])}
        />
      ) : (
        <div className="space-y-6">
          <div aria-live="polite">
            <h2 className="mb-2 text-3xl font-bold text-amber-700">
              {result.emoji} {result.name} <span lang="ko">{result.nameKo}</span>
            </h2>
            <p className="font-semibold">{result.personality}</p>
            <p className="mt-3 text-lg">{result.description}</p>
          </div>
          <CultureCard slug="korean-city-quiz" result={result} />
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 text-xl font-bold">What you might enjoy</h3>
              <ul className="list-disc space-y-2 pl-5">
                {result.pros.map((pro) => (
                  <li key={pro}>{pro}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 text-xl font-bold">Things to consider</h3>
              <ul className="list-disc space-y-2 pl-5">
                {result.cons.map((con) => (
                  <li key={con}>{con}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="rounded-xl bg-amber-50 p-5">
            <h3 className="mb-2 text-xl font-bold">Who might like it</h3>
            <p>{result.bestFor.join(' · ')}</p>
          </div>
          <details>
            <summary className="cursor-pointer py-3 text-lg font-bold text-amber-700">
              Example living costs in the quiz
            </summary>
            <p>
              Rent · {result.avgRent} ({result.avgRentUSD})
            </p>
            <p>
              Monthly costs · {result.livingCost} ({result.livingCostUSD})
            </p>
            <p className="mt-2">
              These figures are illustrative. Check current listings and exchange rates before
              planning a move.
            </p>
          </details>
          <a
            href={'https://www.booking.com/city/kr/' + result.id + '.html'}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-block py-3 font-bold text-amber-700 underline"
          >
            Find accommodation in {result.name} on Booking.com ↗
          </a>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setResult(null)}
              className="rounded-lg bg-gray-100 px-6 py-3 font-bold"
            >
              Try again
            </button>
            <ExploreTools />
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
