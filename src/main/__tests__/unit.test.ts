import {
  InnerWordProgress,
  ProgressMeasure,
  WordProgress,
} from '../../shared/unit';
import { determineQuestions } from '../unit';

jest.mock('../store', () => ({
  getCurrentUnit: jest.fn(),
  getProgress: jest.fn(),
  removeUndoPoint: jest.fn(),
  storeCurrentUnit: jest.fn(),
}));

jest.mock('../wordlist', () => ({
  getWordList: jest.fn(),
}));

function measure(current: number): ProgressMeasure {
  return { current, best: current, history: '' };
}

function nounProgress(
  innerProgress: InnerWordProgress,
  level: number,
): WordProgress {
  return {
    innerProgress,
    level,
    presentNextTime: Date.now(),
  };
}

describe('determineQuestions', () => {
  it('asks the weaker number for a single-gender noun', () => {
    const questions = determineQuestions(
      nounProgress(
        {
          type: 'noun',
          declination: {
            gender: 'male',
            number: 'both',
            maleSingular: measure(5),
            femaleSingular: undefined,
            malePlural: measure(2),
            femalePlural: undefined,
          },
        },
        2,
      ),
    );

    expect(questions).toEqual({
      type: 'singleGenderNounQuestion',
      questions: ['plural'],
    });
  });

  it('includes a weakest form first when choosing declension questions', () => {
    const wordProgress = nounProgress(
      {
        type: 'noun',
        declination: {
          gender: 'bigender',
          number: 'both',
          maleSingular: measure(5),
          femaleSingular: measure(2),
          malePlural: measure(4),
          femalePlural: measure(8),
        },
      },
      2,
    );

    for (let i = 0; i < 20; i += 1) {
      const questions = determineQuestions(wordProgress);
      if (questions.type !== 'declinationQuestion') throw new Error();
      expect(questions.questions[0]).toBe('femaleSingular');
    }
  });

  it('treats an invariant determiner as a simple question', () => {
    const questions = determineQuestions(
      nounProgress(
        {
          type: 'invariantDeterminer',
          standard: measure(1),
        },
        1,
      ),
    );

    expect(questions).toEqual({
      type: 'simpleQuestion',
      questions: undefined,
    });
  });

  it('asks only plural forms for a plural determiner', () => {
    const wordProgress = nounProgress(
      {
        type: 'pluralDeterminer',
        malePlural: measure(3),
        femalePlural: measure(1),
      },
      1,
    );

    const questions = determineQuestions(wordProgress);
    if (questions.type !== 'declinationQuestion') throw new Error();
    expect(questions.questions[0]).toBe('femalePlural');
    expect(
      questions.questions.every(
        (question) => question === 'malePlural' || question === 'femalePlural',
      ),
    ).toBe(true);
  });
});
