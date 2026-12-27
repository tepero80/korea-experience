'use client';

import { useState, useEffect, useEffectEvent, useRef } from 'react';
import CultureCard from '@/components/culture/CultureCard';
import ToolLayout, { ExploreTools } from '@/components/ToolLayout';
import {
  getRandomText,
  calculateTypingResult,
  saveScore,
  getLeaderboard,
  getPersonalBest,
  getDifficultyLabel,
  type TypingText,
  type TypingResult,
  type LeaderboardEntry,
} from '@/lib/korean-typing-test';

export default function KoreanTypingTest() {
  // Game state
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>(
    'beginner',
  );
  const [currentText, setCurrentText] = useState<TypingText | null>(null);
  const [typedText, setTypedText] = useState('');
  const [timeLeft, setTimeLeft] = useState(60);
  const [result, setResult] = useState<TypingResult | null>(null);
  const isActive = currentText !== null && result === null;

  // Leaderboard
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [personalBest, setPersonalBest] = useState<LeaderboardEntry | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const started = useRef<number | null>(null);
  const [localOnly, setLocalOnly] = useState(false);

  useEffect(() => {
    try {
      setLeaderboard(getLeaderboard());
      setPersonalBest(getPersonalBest());
    } catch {
      setLocalOnly(true);
    }
  }, []);

  function startTest() {
    setCurrentText(getRandomText(difficulty));
    setTypedText('');
    setTimeLeft(60);
    setResult(null);
    started.current = performance.now();
  }

  function finishTest() {
    if (!currentText || started.current === null) return;
    const seconds = Math.ceil((performance.now() - started.current) / 1000);
    started.current = null;
    const score = calculateTypingResult(
      currentText.text,
      typedText,
      Math.max(1, Math.min(60, seconds)),
      difficulty,
    );
    setResult(score);
    try {
      saveScore(score);
      setLeaderboard(getLeaderboard());
      setPersonalBest(getPersonalBest());
    } catch {
      setLocalOnly(true);
    }
  }

  // Read the final keystrokes even if the last timer tick was a second ago.
  const tick = useEffectEvent(() => {
    if (started.current === null) return;
    const remaining = 60 - Math.floor((performance.now() - started.current) / 1000);
    if (remaining <= 0) finishTest();
    else setTimeLeft(remaining);
  });

  useEffect(() => {
    if (!isActive) return;
    inputRef.current?.focus();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [isActive]);

  useEffect(() => {
    resultRef.current?.scrollIntoView({ block: 'start' });
  }, [result]);

  // Handle typing
  const handleTyping = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!isActive || !currentText || started.current === null) return;
    if (performance.now() - started.current >= 60_000) return finishTest();
    setTypedText(e.target.value);
  };

  // Render character with color (correct/incorrect/pending)
  const renderTextWithHighlight = () => {
    if (!currentText) return null;

    return currentText.text.split('').map((char, index) => {
      let className = 'text-gray-600'; // pending

      if (index < typedText.length) {
        if (typedText[index] === char) {
          className = 'text-amber-600'; // correct
        } else {
          className = 'text-red-600 bg-red-100'; // incorrect
        }
      }

      if (index === typedText.length && isActive) {
        className += ' animate-pulse bg-yellow-200'; // current cursor position
      }

      return (
        <span key={index} className={className}>
          {char}
        </span>
      );
    });
  };

  return (
    <ToolLayout
      title="Korean Typing Speed Test"
      description="Switch to a Korean keyboard. Type for up to 60 seconds, then challenge a friend to beat your score."
      emoji="⌨️"
    >
      <div className="max-w-4xl mx-auto">
        {localOnly && (
          <p role="status" className="mb-4">
            Local score history is unavailable. You can still play and save your result card.
          </p>
        )}
        {/* Difficulty Selection */}
        {!isActive && !result && (
          <div className="bg-white rounded-xl shadow-lg p-3 sm:p-8 mb-6">
            <h2 className="text-2xl font-bold mb-6 text-center">Choose Difficulty Level</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <button
                aria-pressed={difficulty === 'beginner'}
                onClick={() => setDifficulty('beginner')}
                className={`p-6 rounded-xl border-2 transition-all ${
                  difficulty === 'beginner'
                    ? 'border-amber-500 bg-amber-50'
                    : 'border-gray-200 hover:border-amber-300'
                }`}
              >
                <div className="text-3xl mb-2">🌱</div>
                <div className="font-bold text-lg mb-1">Beginner</div>
                <div className="text-sm text-gray-600">초급</div>
                <div className="text-xs text-gray-500 mt-2">Simple daily phrases</div>
              </button>

              <button
                aria-pressed={difficulty === 'intermediate'}
                onClick={() => setDifficulty('intermediate')}
                className={`p-6 rounded-xl border-2 transition-all ${
                  difficulty === 'intermediate'
                    ? 'border-amber-500 bg-amber-50'
                    : 'border-gray-200 hover:border-amber-300'
                }`}
              >
                <div className="text-3xl mb-2">📚</div>
                <div className="font-bold text-lg mb-1">Intermediate</div>
                <div className="text-sm text-gray-600">중급</div>
                <div className="text-xs text-gray-500 mt-2">Varied vocabulary</div>
              </button>

              <button
                aria-pressed={difficulty === 'advanced'}
                onClick={() => setDifficulty('advanced')}
                className={`p-6 rounded-xl border-2 transition-all ${
                  difficulty === 'advanced'
                    ? 'border-amber-500 bg-amber-50'
                    : 'border-gray-200 hover:border-amber-300'
                }`}
              >
                <div className="text-3xl mb-2">🚀</div>
                <div className="font-bold text-lg mb-1">Advanced</div>
                <div className="text-sm text-gray-600">고급</div>
                <div className="text-xs text-gray-500 mt-2">Complex sentences</div>
              </button>
            </div>

            <p className="mb-4 text-gray-700">
              Speed counts characters typed per minute. The match percentage measures how much of
              the whole prompt you copied correctly.
            </p>
            {/* Personal Best */}
            {personalBest && (
              <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-center gap-3">
                  <span className="text-2xl">🏆</span>
                  <div className="text-center">
                    <div className="text-sm text-gray-600">Your Personal Best</div>
                    <div className="font-bold text-lg">
                      {personalBest.wpm} CPM · {personalBest.accuracy}% ·{' '}
                      {getDifficultyLabel(personalBest.difficulty)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={startTest}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white py-4 px-8 rounded-xl text-xl font-bold hover:from-amber-700 hover:to-orange-700 transition-all shadow-lg"
            >
              Start Test (60 seconds)
            </button>
          </div>
        )}

        {/* Typing Test */}
        {isActive && currentText && (
          <div className="bg-white rounded-xl shadow-lg p-3 sm:p-8 mb-6">
            {/* Timer & Stats */}
            <div className="flex flex-wrap justify-between items-center gap-3 mb-6 pb-4 border-b">
              <div className="text-center">
                <div className="text-sm text-gray-600">Time Left</div>
                <div className="text-3xl font-bold text-amber-700">{timeLeft}s</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-gray-600">Level</div>
                <div className="text-lg font-bold">{getDifficultyLabel(difficulty)}</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-gray-600">Progress</div>
                <div className="text-lg font-bold">
                  {typedText.length} / {currentText.text.length}
                </div>
              </div>
            </div>

            {/* Text to type */}
            <div className="bg-gray-50 p-6 rounded-lg mb-4 text-xl leading-relaxed font-mono">
              <span lang="ko">{renderTextWithHighlight()}</span>
            </div>

            {/* Input area */}
            <textarea
              ref={inputRef}
              aria-label="Type the Korean prompt"
              lang="ko"
              autoComplete="off"
              spellCheck={false}
              maxLength={currentText.text.length}
              value={typedText}
              onChange={handleTyping}
              className="w-full p-4 border-2 border-amber-300 rounded-lg text-lg font-mono focus:outline-none focus:border-amber-500"
              rows={4}
              placeholder="Start typing here... 여기에 타이핑하세요..."
              disabled={!isActive}
            />

            <button
              onClick={finishTest}
              className="mt-4 w-full bg-gray-600 text-white py-3 px-6 rounded-lg hover:bg-gray-700 transition-colors"
            >
              Stop Test
            </button>
          </div>
        )}

        {/* Results */}
        {result && (
          <div ref={resultRef} className="bg-white rounded-xl shadow-lg p-3 sm:p-8 mb-6">
            <div className="text-center mb-8">
              <div className="text-6xl mb-4">{result.rating.split(' ')[0]}</div>
              <h2 className="text-3xl font-bold mb-2">Test Complete!</h2>
              <p className="text-gray-600">
                {result.time}s · {result.correctChars} of {result.totalChars} prompt characters
                matched
              </p>
            </div>

            {/* Stats Grid */}
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              <div className="bg-gradient-to-br from-amber-50 to-orange-50 p-6 rounded-xl">
                <div className="text-sm text-gray-600 mb-1">Typing Speed</div>
                <div className="text-3xl sm:text-4xl font-bold text-amber-700 mb-1">
                  {result.wpm} CPM
                </div>
                <div className="text-xs text-gray-500">Characters Per Minute</div>
              </div>

              <div className="bg-gradient-to-br from-amber-50 to-orange-50 p-6 rounded-xl">
                <div className="text-sm text-gray-600 mb-1">Prompt matched</div>
                <div className="text-3xl sm:text-4xl font-bold text-amber-600 mb-1">
                  {result.accuracy}%
                </div>
                <div className="text-xs text-gray-500">
                  {result.correctChars} / {result.totalChars} correct
                </div>
              </div>

              <div className="bg-gradient-to-br from-amber-50 to-orange-50 p-6 rounded-xl">
                <div className="text-sm text-gray-600 mb-1">Rating</div>
                <div className="text-2xl font-bold text-amber-700">{result.rating}</div>
              </div>

              <div className="bg-gradient-to-br from-orange-50 to-yellow-50 p-6 rounded-xl">
                <div className="text-sm text-gray-600 mb-1">Level</div>
                <div className="text-2xl font-bold text-orange-600">
                  {getDifficultyLabel(result.difficulty)}
                </div>
              </div>
            </div>

            <div className="mb-6">
              <CultureCard slug="korean-typing-test" result={result} />
            </div>
            {/* Tips */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-8">
              <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
                <span>💡</span> Tips to Improve
              </h3>
              <ul className="space-y-2">
                {result.tips.map((tip, index) => (
                  <li key={index} className="text-gray-700">
                    {tip.replace('WPM', 'CPM')}
                  </li>
                ))}
              </ul>
            </div>

            {/* Try Again Button */}
            <button
              onClick={() => {
                setResult(null);
                setCurrentText(null);
                setTypedText('');
              }}
              className="w-full bg-gray-100 text-gray-700 font-semibold py-3 px-6 rounded-lg hover:bg-gray-200 transition-colors"
            >
              🔄 Try Again
            </button>
          </div>
        )}

        {/* Leaderboard */}
        {leaderboard.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-3 sm:p-8">
            <h2 className="text-2xl font-bold mb-6 text-center flex items-center justify-center gap-2">
              <span>🏆</span> Your Top Scores
            </h2>

            <div
              className="overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="Local score history"
            >
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4">Rank</th>
                    <th className="text-left py-3 px-4">Speed</th>
                    <th className="text-left py-3 px-4">Prompt matched</th>
                    <th className="text-left py-3 px-4">Level</th>
                    <th className="text-left py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.slice(0, 10).map((entry, index) => (
                    <tr key={entry.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <span className="font-bold">
                          {index === 0 && '🥇'}
                          {index === 1 && '🥈'}
                          {index === 2 && '🥉'}
                          {index > 2 && `#${index + 1}`}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-amber-700">{entry.wpm} CPM</td>
                      <td className="py-3 px-4">{entry.accuracy}%</td>
                      <td className="py-3 px-4 text-sm">{getDifficultyLabel(entry.difficulty)}</td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {new Date(entry.date).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-6">
          <ExploreTools />
        </div>
      </div>
    </ToolLayout>
  );
}
