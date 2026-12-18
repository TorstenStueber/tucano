import {
  DeclinationQuestions,
  SingleGenderNounQuestions,
  VerbQuestions,
  selectQuestion,
} from '../questions';

describe('selectQuestion', () => {
  it('selects one single-gender noun question', () => {
    const questions: SingleGenderNounQuestions = {
      type: 'singleGenderNounQuestion',
      questions: ['singular', 'plural'],
    };

    expect(selectQuestion(questions, 1)).toEqual({
      type: 'singleGenderNounQuestion',
      questions: ['plural'],
    });
  });

  it('selects one declination question', () => {
    const questions: DeclinationQuestions = {
      type: 'declinationQuestion',
      questions: ['maleSingular', 'femaleSingular', 'malePlural'],
    };

    expect(selectQuestion(questions, 2)).toEqual({
      type: 'declinationQuestion',
      questions: ['malePlural'],
    });
  });

  it('selects one verb question', () => {
    const questions: VerbQuestions = {
      type: 'verbQuestion',
      questions: ['infinitivo', { type: 'indicativoPresente', subType: 'eu' }],
    };

    expect(selectQuestion(questions, 1)).toEqual({
      type: 'verbQuestion',
      questions: [{ type: 'indicativoPresente', subType: 'eu' }],
    });
  });

  it('keeps simple questions unchanged', () => {
    const questions = {
      type: 'simpleQuestion',
      questions: undefined,
    } as const;

    expect(selectQuestion(questions, 0)).toBe(questions);
  });

  it('throws for an invalid question index', () => {
    const questions: SingleGenderNounQuestions = {
      type: 'singleGenderNounQuestion',
      questions: ['singular'],
    };

    expect(() => selectQuestion(questions, 1)).toThrow();
  });
});
