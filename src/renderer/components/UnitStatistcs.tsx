import { UnitStatistics } from '../../shared/unit';

export interface UnitStatisticsProps {
  statistics: UnitStatistics;
}

export default function UnitStatistcs({ statistics }: UnitStatisticsProps) {
  const ups = Object.entries(statistics.up).map(([key, count]) => {
    const [from, to] = key.split('->').map((n) => Number(n));
    return { from, to, count };
  });
  ups.sort((a, b) => a.from - b.from);

  const downs = Object.entries(statistics.down).map(([key, count]) => {
    const [from, to] = key.split('->').map((n) => Number(n));
    return { from, to, count };
  });
  downs.sort((a, b) => a.from - b.from);

  return (
    <div className="mx-auto mt-4 max-w-md space-y-2 text-left">
      {(statistics.new ?? 0) > 0 && (
        <div className="flex items-center justify-between rounded-md bg-white/60 px-3 py-2">
          <span className="text-sm font-medium text-slate-700">
            New words learned
          </span>
          <span className="text-lg font-bold tabular-nums">
            {statistics.new}
          </span>
        </div>
      )}
      {ups.length > 0 && (
        <div className="rounded-md bg-white/60 px-3 py-2">
          <div className="text-sm font-medium text-slate-700">Levelled up</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {ups.map(({ from, to, count }) => (
              <span
                key={`${from}->${to}`}
                className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700"
              >
                {from} → {to}: {count} {count === 1 ? 'word' : 'words'}
              </span>
            ))}
          </div>
        </div>
      )}
      {downs.length > 0 && (
        <div className="rounded-md bg-white/60 px-3 py-2">
          <div className="text-sm font-medium text-slate-700">
            Levelled down
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {downs.map(({ from, to, count }) => (
              <span
                key={`${from}->${to}`}
                className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700"
              >
                {from} → {to}: {count} {count === 1 ? 'word' : 'words'}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
