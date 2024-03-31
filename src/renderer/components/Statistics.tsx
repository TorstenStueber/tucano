import { useCallback, useEffect, useState } from 'react';
import makeIpcCall from '../helpers/ipcCall';
import { Statistics } from '../../shared/unit';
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

  return (
    <div className="px-2 w-2/5">
      <div className="bg-opacity-80 rounded-md bg-slate-300 p-5 shadow-xl">
        <div className="text-center text-2xl font-semibold pb-2">Progress</div>
        <div>Total number of words: {statistics.totalNumberOfWords}</div>
        <div className="font-semibold mt-3">Already practiced</div>
        <div>In total: {statistics.ranks.reduce((a, b) => a + b[1], 0)}</div>
        {statistics.ranks.map((rank) => (
          <div key={rank[0]} className="pl-3">
            - Level {rank[0]}: {rank[1]} words
          </div>
        ))}
        <div className="mt-2">
          Words ready to learn again: {statistics.readyForUnit}
        </div>
        {minutesToNextGetsReady !== undefined && (
          <div className="mt-2">
            Next word gets ready in {minutesToNextGetsReady}
          </div>
        )}
      </div>
    </div>
  );
}
