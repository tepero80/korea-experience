'use client';

import { useState } from 'react';
import ToolLayout, { ExploreTools } from '@/components/ToolLayout';
import CultureCard from '@/components/culture/CultureCard';
import Quiz from '@/components/culture/Quiz';
import { quizQuestions, calculateFoodType, type FoodResult } from '@/lib/korean-food-quiz';

export default function KoreanFoodQuiz() {
  const [result, setResult] = useState<FoodResult | null>(null);
  return (
    <ToolLayout
      title="What Korean Food Matches Your Personality?"
      description="Pick the answers that sound like you. Compare your dish with a friend’s and plan a meal together."
      emoji="🍜"
    >
      {!result ? (
        <Quiz
          questions={quizQuestions}
          onComplete={(answers) => setResult(calculateFoodType(answers))}
        />
      ) : (
        <div className="space-y-6">
          <div aria-live="polite">
            <h2 className="mb-2 text-3xl font-bold text-amber-700">
              {result.emoji} {result.name} <span lang="ko">{result.nameKo}</span>
            </h2>
            <p className="font-semibold">
              {result.category} · {result.flavorProfile}
            </p>
            <p className="mt-3 text-lg">{result.description}</p>
          </div>
          <CultureCard slug="korean-food-quiz" result={result} />
          <div className="rounded-xl bg-amber-50 p-5">
            <h3 className="mb-2 text-xl font-bold">Your traits</h3>
            <p>{result.personality.join(' · ')}</p>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="font-bold">Pair it with</dt>
              <dd>{result.bestPairedWith.join(', ')}</dd>
            </div>
            <div>
              <dt className="font-bold">When to try it</dt>
              <dd>{result.whenToEat}</dd>
            </div>
            <div>
              <dt className="font-bold">Who might like it</dt>
              <dd>{result.perfectFor}</dd>
            </div>
            <div>
              <dt className="font-bold">Similar foods</dt>
              <dd>{result.similarFoods.join(', ')}</dd>
            </div>
          </dl>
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
