import { useMemo, useState } from 'react';
import { DailyRanking } from '../../shared/unit';
import { extractDateString } from '../../shared/date';
import { useRankingsContext } from '../contexts/rankings';

export interface Coordinate {
  x: number;
  y: number;
}
export type PointSequence = Coordinate[];

export type HorizontalLine = { score: number; y: number };

const MIN_WIDTH = 100;
const X_STEP_PER_DAY = 2;

function getFirstAndLastDayOfMonth(yearMonthString: string) {
  const firstDay = new Date(yearMonthString);
  const lastDay = new Date(firstDay);
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0);
  return { firstDay, lastDay };
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function useRanking() {
  const { dailyRanking, reloadDailyRankings } = useRankingsContext();

  const [height, setHeight] = useState(50);

  const processedData = useMemo(() => {
    if (dailyRanking === undefined) return undefined;

    const getSortedRanking = (r: DailyRanking) => {
      const result = Object.entries(r).map(([date, ranking]) => ({
        date,
        ranking,
      }));
      result.sort(({ date: dateA }, { date: dateB }) =>
        dateA < dateB ? -1 : dateA > dateB ? 1 : 0,
      );
      return result;
    };

    let sortedRanking = getSortedRanking(dailyRanking);
    if (sortedRanking.length <= 1) return undefined;

    const minDate = sortedRanking[0].date;
    const maxDate = sortedRanking[sortedRanking.length - 1].date;
    const minMonth = minDate.slice(0, 7);

    const epochOfFirstDay = new Date(minDate).getTime();

    const missingDays: DailyRanking = {};
    let hasMissingDays = false;
    let currentRanking = sortedRanking[0].ranking;
    let currentDay = epochOfFirstDay;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const currentDateString = extractDateString(new Date(currentDay), 'utc');
      if (currentDateString === maxDate) break;

      if (dailyRanking[currentDateString] === undefined) {
        hasMissingDays = true;
        missingDays[currentDateString] = currentRanking;
      } else {
        currentRanking = dailyRanking[currentDateString];
      }

      currentDay += 1000 * 3600 * 24;
    }
    if (hasMissingDays) {
      sortedRanking = getSortedRanking({ ...dailyRanking, ...missingDays });
    }

    const noOfDataPoints = sortedRanking.length;
    const xStep =
      noOfDataPoints > 1
        ? Math.max(X_STEP_PER_DAY, MIN_WIDTH / (noOfDataPoints - 1))
        : 0;

    const sortedRankingWithX = sortedRanking.map(
      ({ date, ranking }, index) => ({
        date,
        ranking,
        x: index * xStep,
      }),
    );

    const months: { x: number; text: string }[] = [];
    const addMonth = (month: string) => {
      const { firstDay, lastDay } = getFirstAndLastDayOfMonth(month);
      const firstDayX =
        ((firstDay.getTime() - epochOfFirstDay) / 1000 / 3600 / 24) * xStep;
      const lastDayX =
        ((lastDay.getTime() - epochOfFirstDay) / 1000 / 3600 / 24) * xStep;

      const yearNumber = parseInt(month.slice(0, 4), 10);
      const monthNumber = parseInt(month.slice(5, 7), 10);
      const text = `${MONTH_NAMES[monthNumber - 1]} ${yearNumber % 1000}`;
      months.push({ x: (firstDayX + lastDayX) / 2, text });
    };

    const verticalLines: number[] = [];
    let currentMonth = minMonth;
    addMonth(currentMonth);
    let previousX = sortedRankingWithX[0].x;
    for (const { date, x } of sortedRankingWithX) {
      if (date.slice(0, 7) !== currentMonth) {
        currentMonth = date.slice(0, 7);
        addMonth(currentMonth);
        verticalLines.push((previousX + x) / 2);
      }
      previousX = x;
    }

    let maximumRank = 0;

    Object.values(dailyRanking).forEach((ranking) =>
      ranking.forEach(([rank]) => {
        maximumRank = Math.max(rank, maximumRank);
      }),
    );

    let maxScore = 0;
    const accumulated: { rank: number; scores: number[] }[] = [];
    let lastRow: number[] | undefined;
    for (let rank = 1; rank <= maximumRank; rank += 1) {
      // eslint-disable-next-line no-loop-func
      const row = sortedRanking.map(({ ranking }, index) => {
        const score = ranking.find(([r]) => r === rank)?.[1] ?? 0;
        const accumulatedScore = score + (lastRow?.[index] ?? 0);
        maxScore = Math.max(maxScore, accumulatedScore);
        return accumulatedScore;
      });
      accumulated.push({ rank, scores: row });
      lastRow = row;
    }

    accumulated.reverse();

    const coordinates: { rank: number; points: PointSequence }[] =
      accumulated.map((row) => ({
        rank: row.rank,
        points: row.scores.map((score, timeIndex) => ({
          x: timeIndex * xStep,
          y: ((maxScore - score) / maxScore) * height,
        })),
      }));

    return {
      width: (noOfDataPoints - 1) * xStep,
      verticalLines,
      months,
      coordinates,
      days: sortedRankingWithX.map(({ date, ranking, x }) => ({
        date,
        ranking,
        x,
      })),
      maxScore,
      maximumRank,
    };
  }, [dailyRanking]);

  const {
    width,
    verticalLines,
    months,
    coordinates,
    days,
    maxScore,
    maximumRank,
  } = processedData ?? {
    width: 0,
    verticalLines: [],
    months: [],
    coordinates: [],
    days: [],
    maxScore: 0,
    maximumRank: 0,
  };

  const horizontalLines: HorizontalLine[] = useMemo(() => {
    if (maxScore === 0) return [{ score: 0, y: height }];

    const differences = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
    for (const difference of differences) {
      if (maxScore / difference < 10) {
        const lines = [];
        let score = 0;
        while (score <= maxScore) {
          lines.push({ score, y: ((maxScore - score) / maxScore) * height });
          score += difference;
        }

        return lines;
      }
    }

    throw new Error('Max score too high');
  }, [maxScore]);

  return {
    width,
    verticalLines,
    months,
    coordinates,
    days,
    maxScore,
    horizontalLines,
    height,
    maximumRank,
    reloadDailyRankings,
    setHeight,
  };
}
