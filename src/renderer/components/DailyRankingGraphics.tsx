import { Fragment, useEffect, useRef } from 'react';
import { useRanking } from '../hooks/rankings';

const PALETTE = [
  '#6c71c4',
  '#268bd2',
  '#2aa198',
  '#859900',
  '#b58900',
  '#cb4b16',
  '#dc322f',
  '#d33682',
];

export default function DailyRankingGraphics() {
  const {
    coordinates,
    horizontalLines,
    verticalLines,
    months,
    width,
    height,
    maximumRank,
    reloadDailyRankings,
  } = useRanking();

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current !== null) {
      const element = containerRef.current;
      element.scrollLeft = element.scrollWidth;
    }
    reloadDailyRankings();
  }, []);

  if (maximumRank === 0) {
    return (
      <div className="px-2 w-3/5">
        <div className="bg-opacity-80 rounded-md bg-slate-300 p-5 shadow-xl">
          <div className="text-center text-2xl font-semibold pb-2">
            Progress History
          </div>
          <div>No data yet. Use this app for a few more days.</div>
        </div>
      </div>
    );
  }

  const ranks = [];
  for (let i = 1; i <= maximumRank; i += 1) {
    ranks.push(i);
  }

  return (
    <div className="px-2 w-3/5">
      <div className="bg-opacity-80 rounded-md bg-slate-300 p-5 shadow-xl">
        <div className="text-center text-2xl font-semibold pb-2">
          Progress History
        </div>
        <div className="bg-white px-4 py-2">
          <div className="text-center text-md pb-2">Levels</div>
          <div className="flex justify-center gap-5">
            {ranks.map((rank) => (
              <div key={rank}>
                <span
                  className="inline-block w-4 h-4 border-slate-800 border-solid border align-middle"
                  style={{
                    backgroundColor: PALETTE[(rank - 1) % PALETTE.length],
                  }}
                />
                <span className="pl-1 align-middle text-sm">{rank}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white flex pb-2 justify-center px-2">
          <svg
            viewBox={`-5 -3 15 ${height + 9}`}
            xmlns="http://www.w3.org/2000/svg"
            className="flex-grow-0 h-52 flex-shrink-0"
          >
            <rect x="-5" y="-3" width="17" height={height + 9} fill="white" />
            {horizontalLines.map(({ y, score }, index) => (
              <Fragment key={y}>
                <line
                  x1="9"
                  y1={y}
                  x2={10}
                  y2={y}
                  stroke={index === 0 ? 'black' : '#aaa'}
                  key={y}
                  strokeWidth={0.2}
                  opacity={0.8}
                />
                <text
                  x="8"
                  y={y}
                  style={{ fontSize: '2.5pt' }}
                  textAnchor="end"
                  dominantBaseline="central"
                >
                  {score}
                </text>
              </Fragment>
            ))}
          </svg>
          <div className="overflow-auto" ref={containerRef}>
            <svg
              viewBox={`-3 -3 ${width + 6} ${height + 9}`}
              xmlns="http://www.w3.org/2000/svg"
              className="h-52 flex-shrink-0 flex-grow-0"
            >
              <rect
                x="-5"
                y="-3"
                width={width + 10}
                height={height + 9}
                fill="white"
              />
              {coordinates.map((pointSequence, index) => {
                const level = index + 1;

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

                const fill = PALETTE[index % PALETTE.length];
                return (
                  <Fragment key={level}>
                    <polygon
                      points={polygonString}
                      fill={fill}
                      stroke="#444"
                      strokeWidth={0.2}
                    />
                    {pointSequence.map(({ x, y }, pointIndex) => (
                      <circle
                        cx={x}
                        cy={y}
                        r="0.6"
                        fill={fill}
                        stroke="#444"
                        strokeWidth={0.2}
                        // eslint-disable-next-line react/no-array-index-key
                        key={pointIndex}
                      />
                    ))}
                  </Fragment>
                );
              })}

              {horizontalLines.map(({ y }, index) => (
                <line
                  x1="-3"
                  y1={y}
                  x2={width + 6}
                  y2={y}
                  stroke={index === 0 ? 'black' : '#aaa'}
                  strokeWidth={0.2}
                  opacity={0.8}
                  key={y}
                />
              ))}
              {verticalLines.map((x) => (
                <line
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={height + 4}
                  stroke="#777"
                  strokeWidth={0.2}
                  opacity={0.8}
                  key={x}
                />
              ))}
              {months.map(({ text, x }) => (
                <text
                  x={x}
                  y={height + 1}
                  style={{ fontSize: '3pt' }}
                  textAnchor="middle"
                  dominantBaseline="hanging"
                  key={x}
                >
                  {text}
                </text>
              ))}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
