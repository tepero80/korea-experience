'use client';

import { useState } from 'react';
import ToolLayout, { ExploreTools } from '@/components/ToolLayout';
import CultureCard from '@/components/culture/CultureCard';
import { generateMeal, formatPrice, type GeneratedMeal } from '@/lib/convenience-store-meals';

export default function ConvenienceStoreMealsPage() {
  const [purpose, setPurpose] = useState<string>('meal');
  const [budget, setBudget] = useState<number>(5000);
  const [meal, setMeal] = useState<GeneratedMeal | null>(null);
  const [error, setError] = useState('');

  function generate() {
    const result = generateMeal(purpose, budget);
    setError(result ? '' : 'No combo found. Try different options.');
    setMeal(result);
  }

  function reset() {
    setMeal(null);
    setPurpose('meal');
    setBudget(5000);
  }

  const priceFormatted = meal ? formatPrice(meal.totalPrice) : null;

  return (
    <ToolLayout
      title="Korean Convenience Store Meal Builder"
      description="Choose a snack break or a meal, then compare your three picks with a friend’s."
      emoji="🏪"
    >
      {error && <p role="alert">{error}</p>}
      {!meal ? (
        /* Input Form */
        <div className="space-y-6">
          {/* Purpose Selection */}
          <fieldset>
            <legend className="block text-sm font-semibold text-gray-700 mb-3">
              What's your purpose? 🎯
            </legend>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { value: 'meal', label: 'Quick Meal', emoji: '🍱', desc: 'Fill your stomach' },
                { value: 'latenight', label: 'Late Night', emoji: '🌙', desc: 'Midnight snack' },
                { value: 'drink', label: 'Drinking', emoji: '🍺', desc: 'Soju party' },
                { value: 'dessert', label: 'Dessert', emoji: '🍰', desc: 'Sweet treat' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={purpose === option.value}
                  onClick={() => setPurpose(option.value)}
                  className={`p-4 rounded-xl border-2 transition-all text-left ${
                    purpose === option.value
                      ? 'border-amber-500 bg-amber-50 shadow-md'
                      : 'border-gray-200 hover:border-amber-300'
                  }`}
                >
                  <div className="text-3xl mb-2">{option.emoji}</div>
                  <div className="font-bold text-gray-900 text-sm mb-1">{option.label}</div>
                  <div className="text-xs text-gray-600">{option.desc}</div>
                </button>
              ))}
            </div>
          </fieldset>

          {/* Budget Selection */}
          <fieldset>
            <legend className="block text-sm font-semibold text-gray-700 mb-3">
              Approximate budget
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { value: 5000, label: '₩5,000', usd: '$3.85', desc: 'Budget friendly' },
                { value: 10000, label: '₩10,000', usd: '$7.69', desc: 'Standard combo' },
                { value: 15000, label: '₩15,000', usd: '$11.54', desc: 'Premium feast' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={budget === option.value}
                  onClick={() => setBudget(option.value)}
                  className={`p-4 rounded-xl border-2 transition-all text-center ${
                    budget === option.value
                      ? 'border-amber-500 bg-green-50 shadow-md'
                      : 'border-gray-200 hover:border-green-300'
                  }`}
                >
                  <div className="font-bold text-gray-900 text-lg mb-1">{option.label}</div>
                  <div className="text-sm text-gray-600 mb-1">{option.usd}</div>
                  <div className="text-xs text-gray-500">{option.desc}</div>
                </button>
              ))}
            </div>
          </fieldset>

          {/* Generate Button */}
          <button
            type="button"
            onClick={generate}
            className="w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white py-4 px-6 rounded-xl font-bold text-lg hover:shadow-lg transition-all"
          >
            🎲 Generate My Combo!
          </button>

          <p className="text-sm text-gray-500 text-center">
            Prices and calories are examples. Results can exceed your target, and stock varies by
            store.
          </p>
        </div>
      ) : (
        /* Result Display */
        <div className="space-y-6">
          {/* Combo Header */}
          <div
            aria-live="polite"
            className="text-center bg-gradient-to-r from-amber-100 via-orange-100 to-amber-100 rounded-2xl p-4 sm:p-8 border-2 border-amber-200"
          >
            <div className="text-5xl mb-4">{meal.combo.emoji}</div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">{meal.combo.name}</h2>
            <p lang="ko" className="text-xl text-gray-600 mb-4">
              {meal.combo.nameKo}
            </p>

            {/* Price & Calories */}
            <div className="flex items-center justify-center gap-6 flex-wrap">
              <div className="bg-white px-6 py-3 rounded-xl shadow-sm">
                <div className="text-sm text-gray-600 mb-1">Example price</div>
                <div className="text-2xl font-bold text-amber-600">{priceFormatted?.krw}</div>
                <div className="text-sm text-gray-500">{priceFormatted?.usd}</div>
              </div>
              <div className="bg-white px-6 py-3 rounded-xl shadow-sm">
                <div className="text-sm text-gray-600 mb-1">Estimated calories</div>
                <div className="text-2xl font-bold text-orange-600">{meal.totalCalories}</div>
                <div className="text-sm text-gray-500">kcal</div>
              </div>
            </div>
          </div>

          <CultureCard slug="convenience-store-meals" result={meal} />
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={generate}
              className="rounded-lg bg-amber-600 px-5 py-3 font-bold text-white"
            >
              Regenerate
            </button>
            <button
              type="button"
              onClick={reset}
              className="rounded-lg bg-gray-100 px-5 py-3 font-bold"
            >
              Start over
            </button>
          </div>
          {/* Items List */}
          <div className="bg-white rounded-xl p-3 sm:p-6 border-2 border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              🛒 Your combo ({meal.items.length})
            </h3>
            <div className="space-y-3">
              {meal.items.map((item, index) => (
                <div
                  key={index}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 bg-gradient-to-r from-gray-50 to-amber-50 rounded-lg border border-gray-200"
                >
                  <div className="flex-1">
                    <div className="font-bold text-gray-900">{item.name}</div>
                    <div lang="ko" className="text-sm text-gray-600">
                      {item.nameKo}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-xs text-gray-500">{item.calories} kcal</span>
                      <span className="text-xs text-gray-400">•</span>
                      <span className="text-xs text-gray-500">{item.stores.join(', ')}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-amber-600">₩{item.price.toLocaleString()}</div>
                    <div className="text-xs text-gray-500">${(item.price / 1300).toFixed(2)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pro Tips */}
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-6 border-2 border-amber-200">
            <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
              💡 Pro Tips
            </h3>
            <p className="text-gray-700 leading-relaxed">{meal.tips}</p>
          </div>

          {/* Store Availability */}
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-6 border-2 border-green-200">
            <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
              🏪 Stores to check
            </h3>
            <div className="flex flex-wrap gap-2">
              {meal.stores.map((store, index) => (
                <span
                  key={index}
                  className="bg-white px-4 py-2 rounded-lg border-2 border-green-300 font-semibold text-amber-700"
                >
                  {store}
                </span>
              ))}
            </div>
            <p className="text-sm text-gray-600 mt-3">
              Check the shelf price and package label at the store. Stock varies by branch. Dollar
              examples use ₩1,300 per US dollar.
            </p>
          </div>
          <ExploreTools />
        </div>
      )}
    </ToolLayout>
  );
}
