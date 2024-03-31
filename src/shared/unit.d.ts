import { Lemma, WordId, WordVariant } from './dictionary/lemma';
import { WordStructure } from './dictionary/wordStructure';
import { WordQuestions } from './questions';

export interface ProgressMeasure {
  current: number;
  best: number;
}

export type InnerWordProgress = WordStructure<ProgressMeasure>;

export interface WordProgress {
  presentNextTime: number; // timestamp that indicates when the word should be learned again
  level: number; // start at 1, 2, ...
  innerProgress: InnerWordProgress;
}

export type Progress = Record<WordId, WordProgress>;

export interface UnitItem {
  word: Lemma;
  sourceTranslation: 'english' | 'german';
  questions: WordQuestions;
  progress: WordProgress;
}

export type Unit = UnitItem[];

export type CurrentUnit = {
  unit: Unit;
  remainingWords: Unit;
};

export interface AnswerResult {
  isCorrect: boolean;
  correctAnswers: WordVariant;
  newCurrentUnit: CurrentUnit;
  newCurrentAnswers: string[];
  givenAnswer: string;
}

export type Ranking = [number, number][];
export type DailyRanking = Record<string, Ranking>;

export interface Statistics {
  ranks: Ranking;
  readyForUnit: number;
  totalNumberOfWords: number;
  pointInTimeNextGetsReady: number | undefined;
}
