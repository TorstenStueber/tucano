import { useState } from 'react';

import { useUnitContext } from '../contexts/unit';
import DailyRankingGraphics from './DailyRankingGraphics';
import Statistics from './Statistics';

const SESSION_LENGTHS = [
  { length: 10, label: 'Short' },
  { length: 20, label: 'Medium' },
  { length: 50, label: 'Long' },
];

export default function Overview() {
  const { startUnit } = useUnitContext();
  const [selectedLength, setSelectedLength] = useState(10);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-8">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 rounded-lg bg-slate-300 bg-opacity-80 p-4 shadow-xl">
        <div className="text-center">
          <h2 className="text-lg font-semibold">Practice session</h2>
          <p className="text-sm text-slate-600">
            Choose how many words to review.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
          <div
            role="group"
            aria-label="Session length"
            className="grid flex-1 grid-cols-3 gap-1 rounded-md bg-slate-400/50 p-1"
          >
            {SESSION_LENGTHS.map(({ length, label }) => (
              <button
                key={length}
                type="button"
                aria-label={`${label}: ${length} words`}
                aria-pressed={selectedLength === length}
                className={`rounded px-2 py-1.5 text-center transition-colors ${
                  selectedLength === length
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-700 hover:bg-white/70'
                }`}
                onClick={() => setSelectedLength(length)}
              >
                <span className="block text-sm font-semibold">{label}</span>
                <span className="block text-xs opacity-80">{length} words</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label={`Start ${selectedLength}-word session`}
            className="rounded-md bg-slate-700 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-slate-600 sm:w-36"
            onClick={() => startUnit(selectedLength)}
          >
            Start session
          </button>
        </div>
      </div>
      <div className="mt-6 flex flex-col gap-4 lg:flex-row">
        <div className="w-full lg:w-2/5">
          <Statistics />
        </div>
        <div className="w-full lg:w-3/5 [&>div]:w-full [&>div]:px-0">
          <DailyRankingGraphics />
        </div>
      </div>
      <div className="mt-8 text-center text-sm font-medium text-white opacity-80 drop-shadow">
        Developed by T. Stüber
      </div>
    </div>
  );
}
