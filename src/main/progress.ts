import { Lemma, WordVariant } from '../shared/dictionary/lemma';
import {
  Conjugation,
  ConjugationImperative,
  ConjugationParticiple,
  ConjugationTime,
  cloneWordStructure,
} from '../shared/dictionary/wordStructure';
import {
  VerbParticipioQuestionTypes,
  VerbQuestionTypes,
  VerbQuestions,
} from '../shared/questions';
import {
  InnerWordProgress,
  Progress,
  ProgressMeasure,
  Ranking,
  Statistics,
  UnitItem,
  WordProgress,
} from '../shared/unit';
import {
  IncludedVerbFormsInTraining,
  getVerbConfiguration,
} from './configuration';

import { getProgress } from './store';
import { getWordList } from './wordlist';

const INITIAL_PROGRESS_MEASURE: ProgressMeasure = {
  current: 1,
  best: 1,
  history: '',
  wrongAnswers: [],
};

const MALE_ARTICLES = new Set(['o', 'os']);
const FEMALE_ARTICLES = new Set(['a', 'as']);

type AnswerHistorySymbol = '+' | '-' | 'g';

function getFirstWord(value: string): string {
  return value.trim().split(/\s+/)[0].toLowerCase();
}

function getIncorrectAnswerSymbol(
  word: Lemma,
  correctAnswers: WordVariant,
  answer: string,
): AnswerHistorySymbol {
  if (word.type !== 'noun') return '-';

  const expectedAnswer = Array.isArray(correctAnswers)
    ? correctAnswers[0] ?? ''
    : correctAnswers;
  const expectedArticle = getFirstWord(expectedAnswer);
  const enteredArticle = getFirstWord(answer);

  const expectedIsMale = MALE_ARTICLES.has(expectedArticle);
  const expectedIsFemale = FEMALE_ARTICLES.has(expectedArticle);
  const enteredIsMale = MALE_ARTICLES.has(enteredArticle);
  const enteredIsFemale = FEMALE_ARTICLES.has(enteredArticle);

  if (
    (expectedIsMale && enteredIsFemale) ||
    (expectedIsFemale && enteredIsMale)
  ) {
    return 'g';
  }

  return '-';
}

function containsAnswer(variant: WordVariant, answer: string): boolean {
  return typeof variant === 'string'
    ? variant === answer
    : variant.includes(answer);
}

function getHeadwordAliasVariant(
  word: Lemma,
  variant: WordVariant,
): WordVariant | undefined {
  const aliases = word.metadata?.aliases;
  if (aliases === undefined || aliases.length === 0) return undefined;

  const containsHeadword =
    typeof variant === 'string'
      ? variant === word.word
      : variant.includes(word.word);

  return containsHeadword ? aliases : undefined;
}

function addArticle(article: string, variant: WordVariant): WordVariant {
  return typeof variant === 'string'
    ? `${article} ${variant}`
    : variant.map((form) => `${article} ${form}`);
}

function getConjugationAnswer(
  conjugation: Conjugation<WordVariant>,
  question: VerbQuestionTypes,
): WordVariant | undefined {
  if (typeof question === 'string') {
    return question === 'infinitivo'
      ? conjugation.infinitivo
      : conjugation.gerundio;
  }

  switch (question.type) {
    case 'participio':
      return conjugation.participio?.[question.subType];

    case 'indicativoPresente':
    case 'indicativoPreteritoImperfeito':
    case 'indicativoPreteritoPerfeito':
    case 'indicativoPreteritoMaisQuePerfeito':
    case 'futuroDePresente':
    case 'futuroDePreterito':
    case 'subjunctivoPresente':
    case 'subjunctivoPreteritoImperfeito':
    case 'subjunctivoFuturo':
    case 'infinitivoPessoal':
      return conjugation[question.type]?.[question.subType];

    case 'imperativoAfirmativo':
    case 'imperativoNegativo':
      return conjugation[question.type]?.[question.subType];
  }

  throw new Error('Unreachable');
}

export function makeInitialProgress(word: Lemma): WordProgress {
  let innerProgress: InnerWordProgress;

  const pick = (value: WordVariant | undefined) => {
    return value === undefined ? undefined : INITIAL_PROGRESS_MEASURE;
  };

  const pickConjugationParticipio = (
    value: ConjugationParticiple<WordVariant> | undefined,
  ) => {
    return value === undefined
      ? undefined
      : {
          maleSingular: pick(value.maleSingular),
          femaleSingular: pick(value.femaleSingular),
          malePlural: pick(value.malePlural),
          femalePlural: pick(value.femalePlural),
        };
  };

  const pickConjugationTime = (
    value: ConjugationTime<WordVariant> | undefined,
  ) => {
    return value === undefined
      ? undefined
      : {
          eu: pick(value.eu),
          ele: pick(value.ele),
          nós: pick(value.nós),
          eles: pick(value.eles),
        };
  };

  const pickConjugationImperative = (
    value: ConjugationImperative<WordVariant> | undefined,
  ) => {
    return value === undefined
      ? undefined
      : {
          ele: pick(value.ele),
          nós: pick(value.nós),
          eles: pick(value.eles),
        };
  };

  const makeConjugationProgress = (
    value: Conjugation<WordVariant>,
  ): Conjugation<ProgressMeasure> => ({
    conjugationForm: value.conjugationForm,
    infinitivo: pick(value.infinitivo),
    gerundio: pick(value.gerundio),
    participio: pickConjugationParticipio(value.participio),
    indicativoPresente: pickConjugationTime(value.indicativoPresente),
    indicativoPreteritoImperfeito: pickConjugationTime(
      value.indicativoPreteritoImperfeito,
    ),
    indicativoPreteritoPerfeito: pickConjugationTime(
      value.indicativoPreteritoPerfeito,
    ),
    indicativoPreteritoMaisQuePerfeito: pickConjugationTime(
      value.indicativoPreteritoMaisQuePerfeito,
    ),
    futuroDePresente: pickConjugationTime(value.futuroDePresente),
    futuroDePreterito: pickConjugationTime(value.futuroDePreterito),
    subjunctivoPresente: pickConjugationTime(value.subjunctivoPresente),
    subjunctivoPreteritoImperfeito: pickConjugationTime(
      value.subjunctivoPreteritoImperfeito,
    ),
    subjunctivoFuturo: pickConjugationTime(value.subjunctivoFuturo),
    imperativoAfirmativo: pickConjugationImperative(value.imperativoAfirmativo),
    imperativoNegativo: pickConjugationImperative(value.imperativoNegativo),
    infinitivoPessoal: pickConjugationTime(value.infinitivoPessoal),
  });

  switch (word.type) {
    case 'noun':
      innerProgress = {
        type: 'noun',
        declination: {
          gender: word.declination.gender,
          number: word.declination.number,
          maleSingular: pick(word.declination.maleSingular),
          femaleSingular: pick(word.declination.femaleSingular),
          malePlural: pick(word.declination.malePlural),
          femalePlural: pick(word.declination.femalePlural),
        },
      };
      break;

    case 'verb':
      innerProgress = {
        type: 'verb',
        conjugation: makeConjugationProgress(word.conjugation),
      };
      break;

    case 'phrase':
      innerProgress =
        word.phrase.kind === 'fixed'
          ? {
              type: 'phrase',
              phrase: {
                kind: 'fixed',
                text: word.phrase.text,
                standard: INITIAL_PROGRESS_MEASURE,
              },
            }
          : {
              type: 'phrase',
              phrase: {
                kind: 'verbal',
                verbWordId: word.phrase.verbWordId,
                suffix: word.phrase.suffix,
                separator: word.phrase.separator,
                conjugation: makeConjugationProgress(word.phrase.conjugation),
              },
            };
      break;

    case 'preposition':
    case 'conjunction':
    case 'adverb':
    case 'interjection':
    case 'simplePronoun':
    case 'invariantDeterminer':
    case 'numeral':
      innerProgress = { type: word.type, standard: INITIAL_PROGRESS_MEASURE };
      break;

    case 'adjective':
    case 'fullPronoun':
    case 'determiner':
      innerProgress = {
        type: word.type,
        maleSingular: INITIAL_PROGRESS_MEASURE,
        femaleSingular: INITIAL_PROGRESS_MEASURE,
        malePlural: INITIAL_PROGRESS_MEASURE,
        femalePlural: INITIAL_PROGRESS_MEASURE,
      };
      break;

    case 'pluralPronoun':
    case 'pluralDeterminer':
      innerProgress = {
        type: word.type,
        malePlural: INITIAL_PROGRESS_MEASURE,
        femalePlural: INITIAL_PROGRESS_MEASURE,
      };
      break;
  }

  return { innerProgress, level: 1, presentNextTime: Date.now() };
}

function getLowestConjugationLevel(
  conjugation: Conjugation<ProgressMeasure>,
): number {
  const pick = (value: ProgressMeasure | undefined) => {
    return value === undefined ? Number.POSITIVE_INFINITY : value.current;
  };

  const verbConfiguration = getVerbConfiguration();
  const pickIf = (
    value: ProgressMeasure | undefined,
    key: keyof IncludedVerbFormsInTraining,
  ) => {
    return value === undefined || !verbConfiguration[key]
      ? Number.POSITIVE_INFINITY
      : value.current;
  };

  const pickConjugationParticipio = (
    value: ConjugationParticiple<ProgressMeasure> | undefined,
    key: keyof IncludedVerbFormsInTraining,
  ) => {
    return value === undefined || !verbConfiguration[key]
      ? Number.POSITIVE_INFINITY
      : Math.min(
          pick(value.maleSingular),
          pick(value.femaleSingular),
          pick(value.malePlural),
          pick(value.femalePlural),
        );
  };

  const pickConjugationTime = (
    value: ConjugationTime<ProgressMeasure> | undefined,
    key: keyof IncludedVerbFormsInTraining,
  ) => {
    return value === undefined || !verbConfiguration[key]
      ? Number.POSITIVE_INFINITY
      : Math.min(
          pick(value.eu),
          pick(value.ele),
          pick(value.nós),
          pick(value.eles),
        );
  };

  const pickConjugationImperative = (
    value: ConjugationImperative<ProgressMeasure> | undefined,
    key: keyof IncludedVerbFormsInTraining,
  ) => {
    return value === undefined || !verbConfiguration[key]
      ? Number.POSITIVE_INFINITY
      : Math.min(pick(value.ele), pick(value.nós), pick(value.eles));
  };

  return Math.min(
    conjugation.infinitivo === undefined
      ? Number.POSITIVE_INFINITY
      : conjugation.infinitivo.current,
    pickIf(conjugation.gerundio, 'gerundio'),
    pickConjugationParticipio(conjugation.participio, 'participio'),
    pickConjugationTime(conjugation.indicativoPresente, 'indicativoPresente'),
    pickConjugationTime(
      conjugation.indicativoPreteritoImperfeito,
      'indicativoPreteritoImperfeito',
    ),
    pickConjugationTime(
      conjugation.indicativoPreteritoPerfeito,
      'indicativoPreteritoPerfeito',
    ),
    pickConjugationTime(
      conjugation.indicativoPreteritoMaisQuePerfeito,
      'indicativoPreteritoMaisQuePerfeito',
    ),
    pickConjugationTime(conjugation.futuroDePresente, 'futuroDePresente'),
    pickConjugationTime(conjugation.futuroDePreterito, 'futuroDePreterito'),
    pickConjugationTime(conjugation.subjunctivoPresente, 'subjunctivoPresente'),
    pickConjugationTime(
      conjugation.subjunctivoPreteritoImperfeito,
      'subjunctivoPreteritoImperfeito',
    ),
    pickConjugationTime(conjugation.subjunctivoFuturo, 'subjunctivoFuturo'),
    pickConjugationImperative(
      conjugation.imperativoAfirmativo,
      'imperativoAfirmativo',
    ),
    pickConjugationImperative(
      conjugation.imperativoNegativo,
      'imperativoNegativo',
    ),
    pickConjugationTime(conjugation.infinitivoPessoal, 'infinitivoPessoal'),
  );
}

export function getLowestLevel(innerProgress: InnerWordProgress): number {
  const pick = (value: ProgressMeasure | undefined) => {
    return value === undefined ? Number.POSITIVE_INFINITY : value.current;
  };

  switch (innerProgress.type) {
    case 'noun':
      return Math.min(
        pick(innerProgress.declination.maleSingular),
        pick(innerProgress.declination.femaleSingular),
        pick(innerProgress.declination.malePlural),
        pick(innerProgress.declination.femalePlural),
      );

    case 'verb':
      return getLowestConjugationLevel(innerProgress.conjugation);

    case 'phrase':
      return innerProgress.phrase.kind === 'fixed'
        ? innerProgress.phrase.standard.current
        : getLowestConjugationLevel(innerProgress.phrase.conjugation);

    case 'preposition':
    case 'conjunction':
    case 'adverb':
    case 'interjection':
    case 'simplePronoun':
    case 'invariantDeterminer':
    case 'numeral':
      return innerProgress.standard.current;

    case 'adjective':
    case 'fullPronoun':
    case 'determiner':
      return Math.min(
        innerProgress.maleSingular.current,
        innerProgress.femaleSingular.current,
        innerProgress.malePlural.current,
        innerProgress.femalePlural.current,
      );

    case 'pluralPronoun':
    case 'pluralDeterminer':
      return Math.min(
        innerProgress.malePlural.current,
        innerProgress.femalePlural.current,
      );
  }

  throw new Error('Unreachable');
}

export function isAnswerCorrect(
  currentWord: UnitItem,
  questionIndex: number,
  answer: string,
): { isCorrect: boolean; correctAnswers: WordVariant } {
  const { word, questions } = currentWord;

  const occurs = (
    variant: WordVariant,
    aliasVariant: WordVariant | undefined,
  ) => {
    return {
      isCorrect:
        containsAnswer(variant, answer) ||
        (aliasVariant !== undefined && containsAnswer(aliasVariant, answer)),
      correctAnswers: variant,
    };
  };

  const occursWithAliases = (variant: WordVariant) => {
    return occurs(variant, getHeadwordAliasVariant(word, variant));
  };

  switch (word.type) {
    case 'noun':
      switch (word.declination.gender) {
        case 'bigender':
          if (questions.type !== 'declinationQuestion') throw new Error();
          {
            const question = questions.questions[questionIndex];

            const expectedWordVariant = word.declination[question];
            if (expectedWordVariant === undefined) throw new Error();

            let expectedArticle: string;
            switch (question) {
              case 'maleSingular':
                expectedArticle = 'o';
                break;

              case 'femaleSingular':
                expectedArticle = 'a';
                break;

              case 'malePlural':
                expectedArticle = 'os';
                break;

              case 'femalePlural':
                expectedArticle = 'as';
                break;
            }

            const aliasVariant = getHeadwordAliasVariant(
              word,
              expectedWordVariant,
            );
            return occurs(
              addArticle(expectedArticle, expectedWordVariant),
              aliasVariant === undefined
                ? undefined
                : addArticle(expectedArticle, aliasVariant),
            );
          }

        case 'male':
        case 'female':
          if (questions.type !== 'singleGenderNounQuestion') throw new Error();
          {
            const question = questions.questions[questionIndex];

            let expectedArticle: string;
            let expectedWordVariant: WordVariant | undefined;
            switch (question) {
              case 'singular':
                switch (word.declination.gender) {
                  case 'male':
                    expectedArticle = 'o';
                    expectedWordVariant = word.declination.maleSingular;
                    break;
                  case 'female':
                    expectedArticle = 'a';
                    expectedWordVariant = word.declination.femaleSingular;
                    break;
                }
                break;

              case 'plural':
                switch (word.declination.gender) {
                  case 'male':
                    expectedArticle = 'os';
                    expectedWordVariant = word.declination.malePlural;
                    break;
                  case 'female':
                    expectedArticle = 'as';
                    expectedWordVariant = word.declination.femalePlural;
                    break;
                }
            }

            if (expectedWordVariant === undefined) throw new Error();
            const aliasVariant = getHeadwordAliasVariant(
              word,
              expectedWordVariant,
            );
            return occurs(
              addArticle(expectedArticle, expectedWordVariant),
              aliasVariant === undefined
                ? undefined
                : addArticle(expectedArticle, aliasVariant),
            );
          }
      }
      break;

    case 'verb':
      if (questions.type !== 'verbQuestion') throw new Error();
      {
        const question = questions.questions[questionIndex];
        const expected = getConjugationAnswer(word.conjugation, question);
        if (expected === undefined) throw new Error();
        return occursWithAliases(expected);
      }

    case 'phrase':
      if (word.phrase.kind === 'fixed') {
        if (questions.type !== 'simpleQuestion') throw new Error();
        return occursWithAliases(word.word);
      }
      if (questions.type !== 'verbQuestion') throw new Error();
      {
        const question = questions.questions[questionIndex];
        const verbForm = getConjugationAnswer(
          word.phrase.conjugation,
          question,
        );
        if (verbForm === undefined) throw new Error();
        return occursWithAliases(verbForm);
      }

    case 'preposition':
    case 'conjunction':
    case 'adverb':
    case 'interjection':
    case 'simplePronoun':
    case 'invariantDeterminer':
    case 'numeral':
      if (questions.type !== 'simpleQuestion') throw new Error();
      return occursWithAliases(word.word);

    case 'adjective':
    case 'fullPronoun':
    case 'determiner':
      if (questions.type !== 'declinationQuestion') throw new Error();
      {
        const question = questions.questions[questionIndex];
        switch (question) {
          case 'maleSingular':
            return occursWithAliases(word.maleSingular);
          case 'femaleSingular':
            return occursWithAliases(word.femaleSingular);
          case 'malePlural':
            return occursWithAliases(word.malePlural);
          case 'femalePlural':
            return occursWithAliases(word.femalePlural);
        }
      }
      break;

    case 'pluralPronoun':
    case 'pluralDeterminer':
      if (questions.type !== 'declinationQuestion') throw new Error();
      {
        const question = questions.questions[questionIndex];
        switch (question) {
          case 'maleSingular':
          case 'femaleSingular':
            throw new Error();
          case 'malePlural':
            return occursWithAliases(word.malePlural);
          case 'femalePlural':
            return occursWithAliases(word.femalePlural);
        }
      }
      break;
  }

  throw new Error('Unreachable');
}

export function updateProgress(
  currentWord: UnitItem,
  answers: string[],
): InnerWordProgress {
  const { progress, word, questions } = currentWord;
  const { innerProgress } = progress;

  const update = (
    progressLevel: ProgressMeasure | undefined,
    result: AnswerHistorySymbol,
    answer: string,
  ): ProgressMeasure => {
    if (progressLevel === undefined) throw new Error();

    const correct = result === '+';
    let newCurrent;
    if (correct) {
      const increment = progressLevel.current < progressLevel.best - 3 ? 2 : 1;
      newCurrent = progressLevel.current + increment;
    } else {
      newCurrent = 1;
    }
    const noOfCorrect = progressLevel.noOfAnswers?.correct ?? 0;
    const noOfWrong = progressLevel.noOfAnswers?.wrong ?? 0;
    const correctIncrement = correct ? 1 : 0;
    const wrongIncrement = correct ? 0 : 1;

    return {
      current: newCurrent,
      best: Math.max(newCurrent, progressLevel.best),
      history: `${progressLevel.history ?? ''}${result}`,
      noOfAnswers: {
        correct: noOfCorrect + correctIncrement,
        wrong: noOfWrong + wrongIncrement,
      },
      wrongAnswers:
        result === '+'
          ? [...(progressLevel.wrongAnswers ?? [])]
          : [...(progressLevel.wrongAnswers ?? []), answer],
    };
  };

  const cloneProgressMeasure = (value: ProgressMeasure) => ({ ...value });
  const newInnerProgress = cloneWordStructure(
    innerProgress,
    cloneProgressMeasure,
  );

  const evaluateAnswer = (questionIndex: number, answer: string) => {
    const { isCorrect, correctAnswers } = isAnswerCorrect(
      currentWord,
      questionIndex,
      answer,
    );

    return isCorrect
      ? ('+' as AnswerHistorySymbol)
      : getIncorrectAnswerSymbol(word, correctAnswers, answer);
  };

  const updateConjugation = (
    conjugation: Conjugation<ProgressMeasure>,
    verbQuestions: VerbQuestions,
  ) => {
    answers.forEach((answer, index) => {
      const question = verbQuestions.questions[index];
      const result = evaluateAnswer(index, answer);

      const updateParticiple = (
        participle: ConjugationParticiple<ProgressMeasure> | undefined,
        subType: VerbParticipioQuestionTypes,
      ) => {
        if (participle === undefined) throw new Error();
        participle[subType] = update(participle[subType], result, answer);
      };

      const updateTime = (
        time: ConjugationTime<ProgressMeasure> | undefined,
        subType: 'eu' | 'ele' | 'nós' | 'eles',
      ) => {
        if (time === undefined) throw new Error();
        time[subType] = update(time[subType], result, answer);
      };

      const updateImperative = (
        imperative: ConjugationImperative<ProgressMeasure> | undefined,
        subType: 'ele' | 'nós' | 'eles',
      ) => {
        if (imperative === undefined) throw new Error();
        imperative[subType] = update(imperative[subType], result, answer);
      };

      if (typeof question === 'string') {
        switch (question) {
          case 'infinitivo':
            conjugation.infinitivo = update(
              conjugation.infinitivo,
              result,
              answer,
            );
            break;

          case 'gerundio':
            conjugation.gerundio = update(conjugation.gerundio, result, answer);
            break;
        }
      } else {
        switch (question.type) {
          case 'participio':
            updateParticiple(conjugation.participio, question.subType);
            break;

          case 'indicativoPresente':
          case 'indicativoPreteritoImperfeito':
          case 'indicativoPreteritoPerfeito':
          case 'indicativoPreteritoMaisQuePerfeito':
          case 'futuroDePresente':
          case 'futuroDePreterito':
          case 'subjunctivoPresente':
          case 'subjunctivoPreteritoImperfeito':
          case 'subjunctivoFuturo':
          case 'infinitivoPessoal':
            updateTime(conjugation[question.type], question.subType);
            break;

          case 'imperativoAfirmativo':
          case 'imperativoNegativo':
            updateImperative(conjugation[question.type], question.subType);
            break;
        }
      }
    });
  };

  switch (word.type) {
    case 'noun':
      if (newInnerProgress.type !== word.type) throw new Error();
      switch (word.declination.gender) {
        case 'bigender':
          if (questions.type !== 'declinationQuestion') throw new Error();

          answers.forEach((answer, index) => {
            const question = questions.questions[index];
            const result = evaluateAnswer(index, answer);

            const currentProgressMeasure =
              newInnerProgress.declination[question];
            if (currentProgressMeasure === undefined) throw new Error();
            newInnerProgress.declination[question] = update(
              currentProgressMeasure,
              result,
              answer,
            );
          });
          break;

        case 'male':
        case 'female':
          if (questions.type !== 'singleGenderNounQuestion') throw new Error();

          answers.forEach((answer, index) => {
            const question = questions.questions[index];
            const result = evaluateAnswer(index, answer);

            const updateField = (
              field:
                | 'maleSingular'
                | 'femaleSingular'
                | 'malePlural'
                | 'femalePlural',
            ) => {
              newInnerProgress.declination[field] = update(
                newInnerProgress.declination[field],
                result,
                answer,
              );
            };

            switch (question) {
              case 'singular':
                switch (word.declination.gender) {
                  case 'male':
                    updateField('maleSingular');
                    break;
                  case 'female':
                    updateField('femaleSingular');
                    break;
                  default:
                    throw new Error('Unreachable');
                }
                break;

              case 'plural':
                switch (word.declination.gender) {
                  case 'male':
                    updateField('malePlural');
                    break;
                  case 'female':
                    updateField('femalePlural');
                    break;
                  default:
                    throw new Error('Unreachable');
                }
            }
          });
          break;
      }
      break;

    case 'verb':
      if (newInnerProgress.type !== word.type) throw new Error();
      if (questions.type !== 'verbQuestion') throw new Error();
      updateConjugation(newInnerProgress.conjugation, questions);
      break;

    case 'phrase':
      if (newInnerProgress.type !== word.type) throw new Error();

      if (word.phrase.kind === 'fixed') {
        if (newInnerProgress.phrase.kind !== 'fixed') throw new Error();
        if (questions.type !== 'simpleQuestion') throw new Error();
        const { phrase } = newInnerProgress;
        answers.forEach((answer, index) => {
          const result = evaluateAnswer(index, answer);
          phrase.standard = update(phrase.standard, result, answer);
        });
        break;
      }

      if (newInnerProgress.phrase.kind !== 'verbal') throw new Error();
      if (questions.type !== 'verbQuestion') throw new Error();
      updateConjugation(newInnerProgress.phrase.conjugation, questions);
      break;

    case 'preposition':
    case 'conjunction':
    case 'adverb':
    case 'interjection':
    case 'simplePronoun':
    case 'invariantDeterminer':
    case 'numeral':
      if (newInnerProgress.type !== word.type) throw new Error();
      if (questions.type !== 'simpleQuestion') throw new Error();
      answers.forEach((answer, index) => {
        const result = evaluateAnswer(index, answer);
        newInnerProgress.standard = update(
          newInnerProgress.standard,
          result,
          answer,
        );
      });
      break;

    case 'adjective':
    case 'fullPronoun':
    case 'determiner':
      if (newInnerProgress.type !== word.type) throw new Error();
      if (questions.type !== 'declinationQuestion') throw new Error();
      answers.forEach((answer, index) => {
        const question = questions.questions[index];
        const result = evaluateAnswer(index, answer);

        newInnerProgress[question] = update(
          newInnerProgress[question],
          result,
          answer,
        );
      });
      break;

    case 'pluralPronoun':
    case 'pluralDeterminer':
      if (newInnerProgress.type !== word.type) throw new Error();
      if (questions.type !== 'declinationQuestion') throw new Error();
      answers.forEach((answer, index) => {
        const question = questions.questions[index];
        const result = evaluateAnswer(index, answer);

        if (question === 'maleSingular' || question === 'femaleSingular')
          throw new Error();

        newInnerProgress[question] = update(
          newInnerProgress[question],
          result,
          answer,
        );
      });
      break;
  }

  return newInnerProgress;
}

export function determinRanking(progress: Progress): Ranking {
  const ranks: Record<number, number> = {};
  const progressValues = Object.values(progress);
  for (const value of progressValues) {
    const rank = value.level;

    if (ranks[rank] === undefined) {
      ranks[rank] = 1;
    } else {
      ranks[rank] += 1;
    }
  }

  const rankArray: Ranking = Object.entries(ranks).map(([rank, count]) => [
    Number(rank),
    count,
  ]);
  rankArray.sort((a, b) => a[0] - b[0]);

  return rankArray;
}

export async function getStatistics(): Promise<Statistics> {
  const progress = getProgress() ?? {};
  const now = Date.now();
  const wordList = await getWordList();
  let readyForUnit = 0;
  let minimumTimeNextGetsReady = Number.POSITIVE_INFINITY;

  Object.values(progress).forEach((value) => {
    if (value.presentNextTime <= now) {
      readyForUnit += 1;
    } else {
      minimumTimeNextGetsReady = Math.min(
        minimumTimeNextGetsReady,
        value.presentNextTime,
      );
    }
  });

  return {
    ranks: determinRanking(progress),
    readyForUnit,
    totalNumberOfWords: wordList.length,
    pointInTimeNextGetsReady:
      minimumTimeNextGetsReady < Number.POSITIVE_INFINITY
        ? minimumTimeNextGetsReady
        : undefined,
  };
}
