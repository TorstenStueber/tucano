import { Lemma, WordId, WordVariant } from './dictionary/lemma';
import { WordStructure } from './dictionary/wordStructure';
import { WordQuestions } from './questions';

export interface ProgressMeasure {
  current: number;
  best: number;
  noOfAnswers?: { correct: number; wrong: number };
  history?: string;
  wrongAnswers?: string[];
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

export interface UnitStatistics {
  up: Record<string, number>;
  down: Record<string, number>;
  new: number;
}

export type CurrentUnitPhase = 'learning' | 'review' | 'complete';

export interface WrongForm {
  wordId: WordId;
  questions: WordQuestions;
}

export interface CurrentUnit {
  noOfWords: number;
  remainingWords: Unit;
  statistics: UnitStatistics;
  phase: CurrentUnitPhase;
  wrongForms: WrongForm[];
  reviewWord?: UnitItem;
}

export interface AnswerResult {
  isCorrect: boolean;
  correctAnswers: WordVariant;
  newCurrentUnit: CurrentUnit;
  newCurrentAnswers: string[];
  givenAnswer: string;
  canUndo: boolean;
}

export type Ranking = [number, number][];
export type DailyRanking = Record<string, Ranking>;

export interface Statistics {
  ranks: Ranking;
  readyForUnit: number;
  totalNumberOfWords: number;
  pointInTimeNextGetsReady: number | undefined;
}
