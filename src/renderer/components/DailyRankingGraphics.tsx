import { Fragment, MouseEvent, useEffect, useRef, useState } from 'react';
import { useRanking } from '../hooks/rankings';

const PALETTE = [
  '#d9668e',
  '#df6a59',
  '#d37812',
  '#b18e15',
  '#879f18',
  '#3eab5e',
  '#1ba995',
  '#19a4b7',
  '#069ce4',
  '#6f8bed',
  '#a17adf',
  '#c46dbd',
];

function colorForRank(rank: number): string {
  return PALETTE[(rank - 1) % PALETTE.length];
}

function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

interface HoveredDay {
  date: string;
  x: number;
  y: number;
}

export default function DailyRankingGraphics() {
  const {
    coordinates,
    days,
    horizontalLines,
    verticalLines,
    months,
    width,
    height,
    maximumRank,
    reloadDailyRankings,
  } = useRanking();

  const scrollRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [hoveredDay, setHoveredDay] = useState<HoveredDay | undefined>();

  useEffect(() => {
    if (scrollRef.current !== null) {
      const element = scrollRef.current;
      element.scrollLeft = element.scrollWidth;
    }
    reloadDailyRankings();
  }, []);

  if (maximumRank === 0) {
    return (
      <div className="w-full">
        <div className="rounded-md bg-slate-300 bg-opacity-80 p-5 shadow-xl">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
            Progress history
          </h2>
          <div className="mt-3 rounded-md bg-white p-5 text-center text-sm text-slate-600">
            No data yet. Use this app for a few more days.
          </div>
        </div>
      </div>
    );
  }

  const ranks = Array.from({ length: maximumRank }, (_, index) => index + 1);
  const hovered =
    hoveredDay === undefined
      ? undefined
      : days.find(({ date }) => date === hoveredDay.date);

  const handleHover = (date: string, event: MouseEvent<SVGRectElement>) => {
    const canvas = canvasRef.current;
    if (canvas === null) return;

    const rect = canvas.getBoundingClientRect();
    const margin = Math.min(104, rect.width / 2);
    setHoveredDay({
      date,
      x: Math.min(
        Math.max(event.clientX - rect.left, margin),
        rect.width - margin,
      ),
      y: event.clientY - rect.top,
    });
  };

  const tooltipAbove = hoveredDay !== undefined && hoveredDay.y > 150;

  return (
    <div className="w-full">
      <div className="rounded-md bg-slate-300 bg-opacity-80 p-5 shadow-xl">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
          Progress history
        </h2>
        <div
          ref={canvasRef}
          className="relative mt-3 rounded-md bg-white px-3 pb-2 pt-3"
        >
          <div className="flex flex-col gap-y-1.5">
            {Array.from(
              { length: Math.ceil(ranks.length / 6) },
              (_, rowIndex) => ranks.slice(rowIndex * 6, rowIndex * 6 + 6),
            ).map((row) => (
              <div key={row[0]} className="flex justify-center gap-x-4">
                {row.map((rank) => (
                  <div key={rank} className="flex w-9 items-center gap-1.5">
                    <span
                      className="h-3 w-3 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: colorForRank(rank) }}
                    />
                    <span className="text-xs tabular-nums text-slate-600">
                      {rank}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="mt-2 flex justify-center">
            <svg
              viewBox={`-5 -3 15 ${height + 9}`}
              xmlns="http://www.w3.org/2000/svg"
              className="flex-grow-0 h-52 flex-shrink-0"
            >
              {horizontalLines.map(({ y, score }, index) => (
                <Fragment key={y}>
                  <line
                    x1="9"
                    y1={y}
                    x2="10"
                    y2={y}
                    stroke={index === 0 ? '#cbd5e1' : '#e2e8f0'}
                    strokeWidth={0.2}
                  />
                  <text
                    x="8"
                    y={y}
                    style={{ fontSize: '2.5pt', fill: '#64748b' }}
                    textAnchor="end"
                    dominantBaseline="central"
                  >
                    {score}
                  </text>
                </Fragment>
              ))}
            </svg>
            <div className="overflow-auto" ref={scrollRef}>
              <svg
                viewBox={`-3 -3 ${width + 6} ${height + 9}`}
                xmlns="http://www.w3.org/2000/svg"
                className="h-52 flex-shrink-0 flex-grow-0"
                onMouseLeave={() => setHoveredDay(undefined)}
              >
                {coordinates.map(({ rank, points: pointSequence }) => {
                  const points: [number, number][] = [
                    [width, height],
                    [0, height],
                    ...pointSequence.map(
                      ({ x, y }) => [x, y] as [number, number],
                    ),
                  ];

                  const polygonString = points
                    .map(([x, y]) => `${x},${y}`)
                    .join(' ');

                  return (
                    <polygon
                      key={rank}
                      points={polygonString}
                      fill={colorForRank(rank)}
                      stroke="#ffffff"
                      strokeWidth={0.35}
                      strokeLinejoin="round"
                    />
                  );
                })}

                {horizontalLines.map(({ y }, index) => (
                  <line
                    x1="-3"
                    y1={y}
                    x2={width + 6}
                    y2={y}
                    stroke={index === 0 ? '#cbd5e1' : '#e2e8f0'}
                    strokeWidth={0.2}
                    key={y}
                  />
                ))}
                {verticalLines.map((x) => (
                  <line
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={height + 4}
                    stroke="#e2e8f0"
                    strokeWidth={0.2}
                    key={x}
                  />
                ))}
                {months.map(({ text, x }) => (
                  <text
                    x={x}
                    y={height + 1}
                    style={{ fontSize: '3pt', fill: '#64748b' }}
                    textAnchor="middle"
                    dominantBaseline="hanging"
                    key={x}
                  >
                    {text}
                  </text>
                ))}

                {hovered !== undefined && (
                  <line
                    x1={hovered.x}
                    y1={0}
                    x2={hovered.x}
                    y2={height}
                    stroke="#94a3b8"
                    strokeWidth={0.2}
                    pointerEvents="none"
                  />
                )}

                {days.map((day, index) => {
                  const xStart =
                    index === 0 ? -3 : (days[index - 1].x + day.x) / 2;
                  const xEnd =
                    index === days.length - 1
                      ? width + 3
                      : (day.x + days[index + 1].x) / 2;

                  return (
                    <rect
                      key={day.date}
                      x={xStart}
                      y={0}
                      width={xEnd - xStart}
                      height={height}
                      fill="white"
                      fillOpacity={0}
                      pointerEvents="all"
                      onMouseEnter={(event) => handleHover(day.date, event)}
                      onMouseMove={(event) => handleHover(day.date, event)}
                    />
                  );
                })}
              </svg>
            </div>
          </div>

          {hovered !== undefined && hoveredDay !== undefined && (
            <div
              className="pointer-events-none absolute z-10 min-w-24 max-w-52 rounded-md bg-slate-900/95 px-3 py-2 text-xs text-slate-100 shadow-lg"
              style={{
                left: hoveredDay.x,
                top: hoveredDay.y + (tooltipAbove ? -10 : 14),
                transform: tooltipAbove
                  ? 'translate(-50%, -100%)'
                  : 'translateX(-50%)',
              }}
            >
              <div className="font-semibold text-slate-200">
                {formatDate(hovered.date)}
              </div>
              <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 tabular-nums">
                {hovered.ranking.map(([rank, count]) => (
                  <span key={rank} className="inline-flex items-center gap-1">
                    <span
                      className="h-2 w-2 rounded-[2px]"
                      style={{ backgroundColor: colorForRank(rank) }}
                    />
                    {count}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
