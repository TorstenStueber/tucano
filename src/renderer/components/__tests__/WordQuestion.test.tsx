import { renderToStaticMarkup } from 'react-dom/server';
import WordQuestion from '../WordQuestion';
import { useUnitContext } from '../../contexts/unit';
import { useUsageContext } from '../../contexts/usage';
import { useTranslationsContext } from '../../contexts/translations';
import { CurrentUnit, UnitItem } from '../../../shared/unit';

jest.mock('../../contexts/unit', () => ({ useUnitContext: jest.fn() }));
jest.mock('../../contexts/usage', () => ({ useUsageContext: jest.fn() }));
jest.mock('../../contexts/translations', () => ({
  useTranslationsContext: jest.fn(),
}));
jest.mock('../../helpers/ipcCall', () => jest.fn());

const mockedUseUnitContext = useUnitContext as jest.Mock;
const mockedUseUsageContext = useUsageContext as jest.Mock;
const mockedUseTranslationsContext = useTranslationsContext as jest.Mock;

const questions = {
  type: 'simpleQuestion',
  questions: undefined,
} as const;

const word: UnitItem['word'] = {
  word: 'de',
  wordId: 1,
  type: 'preposition',
  standard: 'de',
  english: ['of'],
  german: ['von'],
};

const unitItem: UnitItem = {
  word,
  sourceTranslation: 'english',
  questions,
  progress: {
    presentNextTime: 0,
    level: 1,
    innerProgress: {
      type: 'preposition',
      standard: {
        current: 1,
        best: 1,
        history: '',
        wrongAnswers: [],
      },
    },
  },
};

function reviewUnit(): CurrentUnit {
  return {
    noOfWords: 1,
    remainingWords: [],
    statistics: { up: {}, down: {}, new: 0 },
    phase: 'review',
    wrongForms: [{ wordId: 1, questions }],
    reviewWord: unitItem,
  };
}

function renderWithUndoState(canUndo: boolean): string {
  mockedUseUnitContext.mockReturnValue({
    currentUnit: reviewUnit(),
    currentAnswers: [],
    previousAnswerWasCorrect: false,
    correctPreviousAnswer: 'de',
    previousGivenAnswer: 'do',
    canUndo,
    startUnit: jest.fn(),
    cancelUnit: jest.fn(),
    submitAnswer: jest.fn(),
    undoAnswer: jest.fn(),
    resetAllStorage: jest.fn(),
    loadAllStorage: jest.fn(),
  });
  mockedUseUsageContext.mockReturnValue({ usages: {} });
  mockedUseTranslationsContext.mockReturnValue({ english: {}, german: {} });

  return renderToStaticMarkup(<WordQuestion />);
}

describe('WordQuestion undo availability', () => {
  it('keeps undo available after entering review from the final learning answer', () => {
    const html = renderWithUndoState(true);

    expect(html).toContain('Review');
    expect(html).toContain('Undo answer');
  });

  it('hides undo after a review answer has been submitted', () => {
    const html = renderWithUndoState(false);

    expect(html).toContain('Review');
    expect(html).not.toContain('Undo answer');
  });
});
