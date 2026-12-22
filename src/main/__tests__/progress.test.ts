import { Lemma } from '../../shared/dictionary/lemma';
import { UnitItem } from '../../shared/unit';
import {
  isAnswerCorrect,
  makeInitialProgress,
  updateProgress,
} from '../progress';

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

function makeNumeralUnitItem(): UnitItem {
  const word: Lemma = {
    word: 'catorze',
    wordId: 6,
    type: 'numeral',
    standard: 'catorze',
    german: ['vierzehn'],
    english: ['fourteen'],
    metadata: {
      wordId: 6,
      aliases: ['quatorze'],
      searchAliases: ['quatorze-old'],
      contextualAliases: [
        { form: 'quatorze-fem', condition: 'Only in the feminine.' },
      ],
    },
  };

  return {
    word,
    sourceTranslation: 'english',
    questions: { type: 'simpleQuestion', questions: undefined },
    progress: makeInitialProgress(word),
  };
}

function makeAliasNounUnitItem(question: 'singular' | 'plural'): UnitItem {
  const word: Lemma = {
    word: 'forma',
    wordId: 7,
    type: 'noun',
    declination: {
      gender: 'female',
      number: 'both',
      femaleSingular: 'forma',
      femalePlural: 'formas',
    },
    german: ['Form'],
    english: ['shape'],
    metadata: {
      wordId: 7,
      aliases: ['fôrma'],
    },
  };

  return {
    word,
    sourceTranslation: 'english',
    questions: { type: 'singleGenderNounQuestion', questions: [question] },
    progress: makeInitialProgress(word),
  };
}

function makeFixedPhraseUnitItem(): UnitItem {
  const word: Lemma = {
    word: 'de cor',
    wordId: 8,
    type: 'phrase',
    phrase: {
      kind: 'fixed',
      text: 'de cor',
      standard: 'de cor',
    },
    german: ['auswendig'],
    english: ['by heart'],
  };

  return {
    word,
    sourceTranslation: 'english',
    questions: { type: 'simpleQuestion', questions: undefined },
    progress: makeInitialProgress(word),
  };
}

function makeVerbalPhraseUnitItem(): UnitItem {
  const word: Lemma = {
    word: 'ir embora',
    wordId: 9,
    type: 'phrase',
    phrase: {
      kind: 'verbal',
      verbWordId: 16,
      suffix: 'embora',
      separator: ' ',
      conjugation: {
        conjugationForm: 'standard',
        infinitivo: 'ir embora',
        indicativoPresente: {
          eu: 'vou embora',
          ele: 'vai embora',
          nós: 'vamos embora',
          eles: 'vão embora',
        },
      },
    },
    german: ['weggehen'],
    english: ['leave'],
  };

  return {
    word,
    sourceTranslation: 'english',
    questions: {
      type: 'verbQuestion',
      questions: ['infinitivo', { type: 'indicativoPresente', subType: 'eu' }],
    },
    progress: makeInitialProgress(word),
  };
}

describe('isAnswerCorrect', () => {
  it('accepts headword aliases but not search-only or conditional variants', () => {
    const item = makeNumeralUnitItem();

    expect(isAnswerCorrect(item, 0, 'catorze').isCorrect).toBe(true);
    expect(isAnswerCorrect(item, 0, 'quatorze').isCorrect).toBe(true);
    expect(isAnswerCorrect(item, 0, 'quatorze-old').isCorrect).toBe(false);
    expect(isAnswerCorrect(item, 0, 'quatorze-fem').isCorrect).toBe(false);
  });

  it('preserves article agreement for noun aliases and only accepts the headword form', () => {
    const singular = makeAliasNounUnitItem('singular');
    const plural = makeAliasNounUnitItem('plural');

    expect(isAnswerCorrect(singular, 0, 'a forma').isCorrect).toBe(true);
    expect(isAnswerCorrect(singular, 0, 'a fôrma').isCorrect).toBe(true);
    expect(isAnswerCorrect(singular, 0, 'fôrma').isCorrect).toBe(false);
    expect(isAnswerCorrect(plural, 0, 'as formas').isCorrect).toBe(true);
    expect(isAnswerCorrect(plural, 0, 'as fôrmas').isCorrect).toBe(false);
  });

  it('accepts full fixed and verbal phrase answers', () => {
    const fixed = makeFixedPhraseUnitItem();
    expect(isAnswerCorrect(fixed, 0, 'de cor').isCorrect).toBe(true);
    expect(isAnswerCorrect(fixed, 0, 'cor').isCorrect).toBe(false);

    const verbal = makeVerbalPhraseUnitItem();
    expect(isAnswerCorrect(verbal, 0, 'ir embora').isCorrect).toBe(true);
    expect(isAnswerCorrect(verbal, 1, 'vou embora').isCorrect).toBe(true);
    expect(isAnswerCorrect(verbal, 1, 'vou').isCorrect).toBe(false);
  });
});

describe('phrase progress', () => {
  it('tracks fixed phrases as one measure', () => {
    const item = makeFixedPhraseUnitItem();
    const progress = makeInitialProgress(item.word);

    if (
      progress.innerProgress.type !== 'phrase' ||
      progress.innerProgress.phrase.kind !== 'fixed'
    ) {
      throw new Error();
    }
    expect(progress.innerProgress.phrase.standard.current).toBe(1);

    const updated = updateProgress(item, ['de cor']);
    if (updated.type !== 'phrase' || updated.phrase.kind !== 'fixed') {
      throw new Error();
    }
    expect(updated.phrase.standard.history).toBe('+');
  });

  it('tracks verbal phrases in independent verb-style progress', () => {
    const item = makeVerbalPhraseUnitItem();
    const progress = makeInitialProgress(item.word);

    expect(progress.innerProgress.type).toBe('phrase');
    const updated = updateProgress(item, ['ir embora', 'vou embora']);
    if (updated.type !== 'phrase' || updated.phrase.kind !== 'verbal') {
      throw new Error();
    }
    if (updated.phrase.conjugation.indicativoPresente === undefined) {
      throw new Error();
    }
    expect(updated.phrase.conjugation.infinitivo?.history).toBe('+');
    expect(updated.phrase.conjugation.indicativoPresente.eu?.history).toBe('+');
  });
});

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
