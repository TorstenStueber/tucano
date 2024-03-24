import { useEffect, useState } from 'react';
import makeIpcCall from '../helpers/ipcCall';
import { Statistics } from '../../shared/unit';

export default function Statistics() {
  const [statistics, setStatistics] = useState<Statistics | undefined>(
    undefined,
  );

  useEffect(() => {
    (async () => {
      const result = await makeIpcCall('getStatistics');
      setStatistics(result);
    })().catch(console.error);
  }, []);

  if (statistics === undefined) return null;

  return (
    <div className="flex justify-center mt-8">
      <div className="bg-opacity-80 rounded-md bg-slate-300 w-1/2 p-5 shadow-xl">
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
      </div>
    </div>
  );
}
