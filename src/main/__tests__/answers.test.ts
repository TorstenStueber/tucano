import { Lemma } from '../../shared/dictionary/lemma';
import {
  CurrentUnit,
  DailyRanking,
  Progress,
  UnitItem,
  WrongForm,
} from '../../shared/unit';
import submitAnswer from '../answers';
import { makeInitialProgress } from '../progress';
import * as store from '../store';

const mockState: {
  currentUnit?: CurrentUnit;
  progress?: Progress;
  currentAnswers?: string[];
  dailyRanking?: DailyRanking;
} = {};

let mockWords: Lemma[] = [];

jest.mock('../store', () => ({
  getCurrentUnit: jest.fn(() => mockState.currentUnit),
  getProgress: jest.fn(() => mockState.progress),
  getCurrentAnswers: jest.fn(() => mockState.currentAnswers),
  getDailyRanking: jest.fn(() => mockState.dailyRanking),
  storeCurrentUnit: jest.fn((unit: CurrentUnit | undefined) => {
    if (unit === undefined) {
      mockState.currentUnit = undefined;
      return;
    }

    const storedUnit = { ...unit };
    delete storedUnit.reviewWord;
    mockState.currentUnit = storedUnit;
  }),
  storeProgress: jest.fn((progress: Progress | undefined) => {
    mockState.progress = progress;
  }),
  storeCurrentAnswers: jest.fn((answers: string[] | undefined) => {
    mockState.currentAnswers = answers;
  }),
  storeDailyRanking: jest.fn((dailyRanking: DailyRanking | undefined) => {
    mockState.dailyRanking = dailyRanking;
  }),
  storeUndoPoint: jest.fn(),
  removeUndoPoint: jest.fn(),
  undo: jest.fn(),
}));

jest.mock('../wordlist', () => ({
  getWordList: jest.fn(() => mockWords),
}));

const mockedStore = store as jest.Mocked<typeof store>;

function makeSimpleWord(word: string, wordId: number): Lemma {
  return {
    word,
    wordId,
    type: 'preposition',
    standard: word,
    german: [],
    english: [],
  };
}

function makeDeterminerWord(): Lemma {
  return {
    word: 'o',
    wordId: 100,
    type: 'determiner',
    maleSingular: 'o',
    femaleSingular: 'a',
    malePlural: 'os',
    femalePlural: 'as',
    german: [],
    english: [],
  };
}

function makeDeterminerUnitItem(): UnitItem {
  const word = makeDeterminerWord();
  return {
    word,
    sourceTranslation: 'english',
    questions: {
      type: 'declinationQuestion',
      questions: ['maleSingular', 'femaleSingular'],
    },
    progress: makeInitialProgress(word),
  };
}

function baseCurrentUnit(remainingWords: UnitItem[]): CurrentUnit {
  return {
    noOfWords: remainingWords.length,
    remainingWords,
    statistics: { up: {}, down: {}, new: 0 },
    phase: 'learning',
    wrongForms: [],
  };
}

function reviewCurrentUnit(wrongForms: WrongForm[]): CurrentUnit {
  return {
    noOfWords: wrongForms.length,
    remainingWords: [],
    statistics: { up: {}, down: {}, new: 0 },
    phase: 'review',
    wrongForms,
  };
}

describe('submitAnswer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockState.currentUnit = undefined;
    mockState.progress = {};
    mockState.currentAnswers = [];
    mockState.dailyRanking = {};
    mockWords = [];
  });

  it('starts a review phase with only the wrong form and does not record it again', async () => {
    const determiner = makeDeterminerUnitItem();
    mockState.currentUnit = baseCurrentUnit([determiner]);
    mockWords = [determiner.word];

    const firstAnswer = await submitAnswer('o');
    expect(firstAnswer.isCorrect).toBe(true);
    expect(firstAnswer.newCurrentUnit.phase).toBe('learning');
    expect(firstAnswer.canUndo).toBe(true);

    mockedStore.removeUndoPoint.mockClear();
    const secondAnswer = await submitAnswer('x');
    expect(secondAnswer.isCorrect).toBe(false);
    expect(secondAnswer.newCurrentUnit.phase).toBe('review');
    expect(secondAnswer.canUndo).toBe(true);
    expect(mockedStore.removeUndoPoint).not.toHaveBeenCalled();
    expect(secondAnswer.newCurrentUnit.wrongForms).toEqual([
      {
        wordId: 100,
        questions: {
          type: 'declinationQuestion',
          questions: ['femaleSingular'],
        },
      },
    ]);
    expect(secondAnswer.newCurrentUnit.reviewWord?.questions).toEqual({
      type: 'declinationQuestion',
      questions: ['femaleSingular'],
    });

    const progressBeforeReview = JSON.stringify(mockState.progress);
    mockedStore.storeProgress.mockClear();
    mockedStore.storeDailyRanking.mockClear();
    mockedStore.storeUndoPoint.mockClear();

    const reviewAnswer = await submitAnswer('a');
    expect(reviewAnswer.isCorrect).toBe(true);
    expect(reviewAnswer.canUndo).toBe(false);
    expect(reviewAnswer.newCurrentUnit.phase).toBe('complete');
    expect(reviewAnswer.newCurrentUnit.wrongForms).toEqual([]);
    expect(reviewAnswer.newCurrentUnit.reviewWord).toBeUndefined();
    expect(JSON.stringify(mockState.progress)).toBe(progressBeforeReview);
    expect(mockedStore.storeProgress).not.toHaveBeenCalled();
    expect(mockedStore.storeDailyRanking).not.toHaveBeenCalled();
    expect(mockedStore.storeUndoPoint).not.toHaveBeenCalled();
    expect(mockedStore.removeUndoPoint).toHaveBeenCalledTimes(1);
  });

  it('rotates wrong review forms and removes them after a correct answer', async () => {
    const firstWord = makeSimpleWord('a', 1);
    const secondWord = makeSimpleWord('e', 2);
    mockWords = [firstWord, secondWord];
    mockState.currentUnit = reviewCurrentUnit([
      {
        wordId: 1,
        questions: { type: 'simpleQuestion', questions: undefined },
      },
      {
        wordId: 2,
        questions: { type: 'simpleQuestion', questions: undefined },
      },
    ]);

    const wrongReview = await submitAnswer('wrong');
    expect(wrongReview.canUndo).toBe(false);
    expect(
      wrongReview.newCurrentUnit.wrongForms.map((form) => form.wordId),
    ).toEqual([2, 1]);
    expect(wrongReview.newCurrentUnit.reviewWord?.word.word).toBe('e');
    expect(wrongReview.newCurrentUnit.phase).toBe('review');

    const correctReview = await submitAnswer('e');
    expect(correctReview.canUndo).toBe(false);
    expect(
      correctReview.newCurrentUnit.wrongForms.map((form) => form.wordId),
    ).toEqual([1]);
    expect(correctReview.newCurrentUnit.reviewWord?.word.word).toBe('a');
    expect(correctReview.newCurrentUnit.phase).toBe('review');

    const finalReview = await submitAnswer('a');
    expect(finalReview.canUndo).toBe(false);
    expect(finalReview.newCurrentUnit.wrongForms).toEqual([]);
    expect(finalReview.newCurrentUnit.phase).toBe('complete');
    expect(mockedStore.storeProgress).not.toHaveBeenCalled();
    expect(mockState.progress).toEqual({});
  });
});
