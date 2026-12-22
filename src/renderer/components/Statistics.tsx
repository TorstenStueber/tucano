import { useCallback, useEffect, useState } from 'react';
import makeIpcCall from '../helpers/ipcCall';
import { Statistics } from '../../shared/unit';
import { getVocabularyLevelProgress } from '../../shared/vocabularyLevel';
import { getTimeDifferenceString } from '../helpers/time';

export default function Statistics() {
  const [statistics, setStatistics] = useState<Statistics | undefined>(
    undefined,
  );

  const [minutesToNextGetsReady, setMinutesToNextGetsReady] = useState<
    string | undefined
  >(undefined);

  const updateStatistics = useCallback((getIsMounted: () => boolean) => {
    makeIpcCall('getStatistics')
      .then((result) => {
        if (getIsMounted()) setStatistics(result);
        return undefined;
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const updateTimeDifference = () => {
      const timeDifferenceString = getTimeDifferenceString(
        statistics?.pointInTimeNextGetsReady,
      );

      if (
        timeDifferenceString === undefined &&
        statistics?.pointInTimeNextGetsReady !== undefined
      ) {
        updateStatistics(() => isMounted);
      } else {
        setMinutesToNextGetsReady(timeDifferenceString);
      }
    };

    updateTimeDifference();
    const interval = setInterval(updateTimeDifference, 1000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [statistics?.pointInTimeNextGetsReady]);

  useEffect(() => {
    let isMounted = true;

    updateStatistics(() => isMounted);

    return () => {
      isMounted = false;
    };
  }, []);

  if (statistics === undefined) return null;

  const practiced = statistics.ranks.reduce((a, b) => a + b[1], 0);
  const total = statistics.totalNumberOfWords;
  const percent = total > 0 ? Math.round((practiced / total) * 100) : 0;
  const vocabularyLevel = getVocabularyLevelProgress(practiced, total);
  const vocabularyLevelPercent = Math.round(vocabularyLevel.fraction * 100);
  const maxRankCount = Math.max(
    ...statistics.ranks.map(([, count]) => count),
    1,
  );

  return (
    <div className="flex h-full w-full flex-col rounded-md bg-slate-300 bg-opacity-80 p-5 shadow-xl">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
          Progress
        </h2>
        <span className="text-sm font-semibold tabular-nums text-slate-700">
          {percent}%
        </span>
      </div>
      <div className="mt-1 text-2xl font-bold leading-tight">
        {practiced}
        <span className="text-base font-medium text-slate-600">
          {' '}
          of {total} words practiced
        </span>
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-slate-400/60"
        role="progressbar"
        aria-label="Words practiced"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={practiced}
      >
        <div
          className="h-full rounded-full bg-slate-700"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="mt-3 rounded-md bg-white/60 p-3">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Vocabulary level
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-3">
          <span className="text-2xl font-bold leading-none">
            {vocabularyLevel.level}
          </span>
          <span className="text-sm font-semibold tabular-nums text-slate-800">
            {vocabularyLevel.wordsCompletedInLevel} /{' '}
            {vocabularyLevel.wordsInLevel} words
          </span>
        </div>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-slate-400/60"
          role="progressbar"
          aria-label={`${vocabularyLevel.level} vocabulary progress`}
          aria-valuemin={0}
          aria-valuemax={vocabularyLevel.wordsInLevel}
          aria-valuenow={vocabularyLevel.wordsCompletedInLevel}
        >
          <div
            className="h-full rounded-full bg-slate-700"
            style={{ width: `${vocabularyLevelPercent}%` }}
          />
        </div>
        <div className="mt-1 text-right text-xs text-slate-600">
          {vocabularyLevelPercent}% of this level
        </div>
      </div>
      <div className="mt-4 rounded-md bg-white/60 p-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Due now
            </div>
            <div className="mt-0.5 text-2xl font-bold tabular-nums">
              {statistics.readyForUnit}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Next review
            </div>
            <div className="mt-0.5 text-base font-semibold text-slate-800">
              {minutesToNextGetsReady !== undefined
                ? `in ${minutesToNextGetsReady}`
                : '—'}
            </div>
          </div>
        </div>
      </div>
      {statistics.ranks.some(([, count]) => count > 0) && (
        <div className="mt-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            By level
          </div>
          <div className="mt-2 space-y-1.5">
            {statistics.ranks.map(([level, count]) =>
              count > 0 ? (
                <div key={level} className="flex items-center gap-2 text-sm">
                  <span className="w-16 shrink-0 text-slate-600">
                    Level {level}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-400/50">
                    <div
                      className="h-full rounded-full bg-slate-700"
                      style={{ width: `${(count / maxRankCount) * 100}%` }}
                    />
                  </div>
                  <span className="w-8 shrink-0 text-right font-semibold tabular-nums">
                    {count}
                  </span>
                </div>
              ) : null,
            )}
          </div>
        </div>
      )}
    </div>
  );
}
