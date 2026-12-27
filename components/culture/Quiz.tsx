'use client';

import { useState } from 'react';

type Question = { question: string; options: { text: string }[] };

export default function Quiz({
  questions,
  onComplete,
}: {
  questions: Question[];
  onComplete: (answers: number[][]) => void;
}) {
  const [answers, setAnswers] = useState<number[][]>([]);
  const current = questions[answers.length];
  const step = answers.length + 1;

  function choose(index: number) {
    const next = [...answers, [index]];
    if (next.length === questions.length) onComplete(next);
    else setAnswers(next);
  }

  return (
    <div className="space-y-5">
      <div aria-live="polite" aria-atomic="true">
        <p className="mb-2 font-semibold text-amber-700">
          Question {step} of {questions.length}
        </p>
        <progress
          aria-label="Quiz progress"
          className="block h-2 w-full accent-amber-600"
          value={step}
          max={questions.length}
        />
        <h2 className="mt-5 text-2xl font-bold">{current.question}</h2>
      </div>
      <div className="space-y-3">
        {current.options.map((option, index) => (
          <button
            key={index}
            type="button"
            onClick={() => choose(index)}
            className="min-h-12 w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-left font-semibold hover:border-amber-600 hover:bg-amber-50 focus-visible:border-amber-600"
          >
            {option.text}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-between gap-2">
        <button
          type="button"
          disabled={!answers.length}
          onClick={() => setAnswers(answers.slice(0, -1))}
          className="min-h-11 px-2 font-bold text-amber-700 disabled:text-gray-600"
        >
          ← Previous
        </button>
        <button
          type="button"
          onClick={() => setAnswers([])}
          className="min-h-11 px-2 font-bold text-amber-700"
        >
          Start over
        </button>
      </div>
    </div>
  );
}
