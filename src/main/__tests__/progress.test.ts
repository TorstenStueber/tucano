import { Lemma } from '../../shared/dictionary/lemma';
import { UnitItem } from '../../shared/unit';
import { makeInitialProgress, updateProgress } from '../progress';

jest.mock('../store', () => ({
  getProgress: jest.fn(),
}));

jest.mock('../wordlist', () => ({
  getWordList: jest.fn(),
}));

function makeSimpleUnitItem(): UnitItem {
  const word: Lemma = {
    word: 'a',
    wordId: 1,
    type: 'preposition',
    standard: 'a',
    german: [],
    english: [],
  };

  return {
    word,
    sourceTranslation: 'english',
    questions: {
      type: 'simpleQuestion',
      questions: undefined,
    },
    progress: makeInitialProgress(word),
  };
}

function makeDeterminerUnitItem(): UnitItem {
  const word: Lemma = {
    word: 'o',
    wordId: 2,
    type: 'determiner',
    maleSingular: 'o',
    femaleSingular: 'a',
    malePlural: 'os',
    femalePlural: 'as',
    german: [],
    english: [],
  };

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

function makeNounUnitItem(): UnitItem {
  const word: Lemma = {
    word: 'aluno',
    wordId: 3,
    type: 'noun',
    declination: {
      gender: 'bigender',
      number: 'both',
      maleSingular: 'aluno',
      femaleSingular: 'aluna',
      malePlural: 'alunos',
      femalePlural: 'alunas',
    },
    german: [],
    english: [],
  };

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

function makeInvariantDeterminerUnitItem(): UnitItem {
  const word: Lemma = {
    word: 'cada',
    wordId: 4,
    type: 'invariantDeterminer',
    standard: 'cada',
    german: [],
    english: [],
  };

  return {
    word,
    sourceTranslation: 'english',
    questions: { type: 'simpleQuestion', questions: undefined },
    progress: makeInitialProgress(word),
  };
}

function makePluralDeterminerUnitItem(): UnitItem {
  const word: Lemma = {
    word: 'ambos',
    wordId: 5,
    type: 'pluralDeterminer',
    malePlural: 'ambos',
    femalePlural: 'ambas',
    german: [],
    english: [],
  };

  return {
    word,
    sourceTranslation: 'english',
    questions: {
      type: 'declinationQuestion',
      questions: ['malePlural', 'femalePlural'],
    },
    progress: makeInitialProgress(word),
  };
}

describe('updateProgress', () => {
  it('appends the answer result to the form history', () => {
    const updated = updateProgress(makeSimpleUnitItem(), ['a']);
    if (updated.type !== 'preposition') throw new Error();
    expect(updated.standard.history).toBe('+');
    expect(updated.standard.wrongAnswers).toEqual([]);

    const incorrect = updateProgress(makeSimpleUnitItem(), ['b']);
    if (incorrect.type !== 'preposition') throw new Error();
    expect(incorrect.standard.history).toBe('-');
    expect(incorrect.standard.wrongAnswers).toEqual(['b']);
  });

  it('records history independently for each answered form', () => {
    const updated = updateProgress(makeDeterminerUnitItem(), ['o', 'a']);
    if (updated.type !== 'determiner') throw new Error();

    expect(updated.maleSingular.history).toBe('+');
    expect(updated.femaleSingular.history).toBe('+');
    expect(updated.malePlural.history).toBe('');
    expect(updated.femalePlural.history).toBe('');
  });

  it('marks answers with the opposite-gender article', () => {
    const updated = updateProgress(makeNounUnitItem(), ['a aluno', 'o aluna']);
    if (updated.type !== 'noun') throw new Error();

    expect(updated.declination.maleSingular?.history).toBe('g');
    expect(updated.declination.femaleSingular?.history).toBe('g');
    expect(updated.declination.maleSingular?.wrongAnswers).toEqual(['a aluno']);
    expect(updated.declination.femaleSingular?.wrongAnswers).toEqual([
      'o aluna',
    ]);
  });

  it('does not mark other incorrect noun answers as gender errors', () => {
    const updated = updateProgress(makeNounUnitItem(), ['o aluna', 'a alunas']);
    if (updated.type !== 'noun') throw new Error();

    expect(updated.declination.maleSingular?.history).toBe('-');
    expect(updated.declination.femaleSingular?.history).toBe('-');
    expect(updated.declination.maleSingular?.wrongAnswers).toEqual(['o aluna']);
    expect(updated.declination.femaleSingular?.wrongAnswers).toEqual([
      'a alunas',
    ]);
  });

  it('keeps previous wrong answers and appends new ones', () => {
    const first = updateProgress(makeSimpleUnitItem(), ['b']);
    const secondItem = makeSimpleUnitItem();
    secondItem.progress = {
      ...secondItem.progress,
      innerProgress: first,
    };

    const second = updateProgress(secondItem, ['c']);
    if (second.type !== 'preposition') throw new Error();
    expect(second.standard.wrongAnswers).toEqual(['b', 'c']);

    const thirdItem = makeSimpleUnitItem();
    thirdItem.progress = {
      ...thirdItem.progress,
      innerProgress: second,
    };
    const third = updateProgress(thirdItem, ['a']);
    if (third.type !== 'preposition') throw new Error();
    expect(third.standard.wrongAnswers).toEqual(['b', 'c']);
  });

  it('tracks invariant determiners through their standard form', () => {
    const updated = updateProgress(makeInvariantDeterminerUnitItem(), ['cada']);
    if (updated.type !== 'invariantDeterminer') throw new Error();
    expect(updated.standard.history).toBe('+');
  });

  it('tracks plural determiners through their plural forms', () => {
    const updated = updateProgress(makePluralDeterminerUnitItem(), [
      'ambos',
      'ambas',
    ]);
    if (updated.type !== 'pluralDeterminer') throw new Error();
    expect(updated.malePlural.history).toBe('+');
    expect(updated.femalePlural.history).toBe('+');
  });
});
