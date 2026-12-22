export type VocabularyLevelName = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface VocabularyLevelProgress {
  level: VocabularyLevelName;
  wordsInLevel: number;
  wordsCompletedInLevel: number;
  fraction: number;
}

const LEVEL_RANGES: readonly {
  level: VocabularyLevelName;
  lowerBound: number;
  upperBound: number;
}[] = [
  { level: 'A1', lowerBound: 0, upperBound: 750 },
  { level: 'A2', lowerBound: 750, upperBound: 1500 },
  { level: 'B1', lowerBound: 1500, upperBound: 2500 },
  { level: 'B2', lowerBound: 2500, upperBound: 5000 },
  { level: 'C1', lowerBound: 5000, upperBound: 9000 },
  { level: 'C2', lowerBound: 9000, upperBound: Number.POSITIVE_INFINITY },
];

export function getVocabularyLevelProgress(
  practicedWords: number,
  totalWords: number,
): VocabularyLevelProgress {
  const total = Math.max(0, Math.floor(totalWords));
  const practiced = Math.max(0, Math.min(total, Math.floor(practicedWords)));

  const selected =
    LEVEL_RANGES.find((range) => practiced <= range.upperBound) ??
    LEVEL_RANGES[LEVEL_RANGES.length - 1];

  const wordsInLevel = Number.isFinite(selected.upperBound)
    ? selected.upperBound - selected.lowerBound
    : Math.max(0, total - selected.lowerBound);
  const wordsCompletedInLevel = Math.max(
    0,
    Math.min(wordsInLevel, practiced - selected.lowerBound),
  );

  return {
    level: selected.level,
    wordsInLevel,
    wordsCompletedInLevel,
    fraction: wordsInLevel > 0 ? wordsCompletedInLevel / wordsInLevel : 0,
  };
}
