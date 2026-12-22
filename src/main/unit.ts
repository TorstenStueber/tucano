import { Lemma, WordId } from '../shared/dictionary/lemma';
import { Conjugation } from '../shared/dictionary/wordStructure';
import { VerbQuestionTypes, WordQuestions } from '../shared/questions';
import {
  CurrentUnit,
  Progress,
  ProgressMeasure,
  Unit,
  UnitItem,
  WordProgress,
} from '../shared/unit';
import { getVerbConfiguration } from './configuration';
import { makeInitialProgress } from './progress';
import { getTranslationOverride } from './translationOverridesState';
import {
  getCurrentUnit,
  getProgress,
  removeUndoPoint,
  storeCurrentUnit,
} from './store';

import { getWordList } from './wordlist';

function shuffle<S>(array: S[]): S[] {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
}

function chooseSourceTranslation(word: Lemma): 'english' | 'german' {
  const german =
    getTranslationOverride(word.wordId, 'german') ?? word.german ?? [];
  if (german.length === 0) return 'english';
  return Math.random() >= 0.5 ? 'english' : 'german';
}

function chooseCategories<S>(
  minimumLevel: number,
  categories: [S, ProgressMeasure | undefined][],
): S[] {
  let selected = 0;

  const candidates = shuffle(categories).filter(
    (category): category is [S, ProgressMeasure] => category[1] !== undefined,
  );

  if (candidates.length === 0) return [];

  let weakestCandidate = candidates[0];
  candidates.forEach((candidate) => {
    if (candidate[1].current < weakestCandidate[1].current) {
      weakestCandidate = candidate;
    }
  });
  const weakestLevel = weakestCandidate[1].current;

  let weakestSelected = false;
  const selectedCategories: [S, ProgressMeasure][] = candidates.filter(
    (category): category is [S, ProgressMeasure] => {
      const [, level] = category;
      const select =
        Math.random() + selected / 4 < 1.7 ** (minimumLevel - level.current);
      if (select) {
        selected += 1;
        if (level.current === weakestLevel) {
          weakestSelected = true;
        }
      }
      return select;
    },
  );

  if (!weakestSelected) {
    selectedCategories.unshift(weakestCandidate);
  } else {
    const weakestIndex = selectedCategories.findIndex(
      ([, level]) => level.current === weakestLevel,
    );
    if (weakestIndex > 0) {
      const [weakest] = selectedCategories.splice(weakestIndex, 1);
      selectedCategories.unshift(weakest);
    }
  }

  return selectedCategories.map(([category]) => category);
}

function determineVerbQuestions(
  conjugation: Conjugation<ProgressMeasure>,
  level: number,
): WordQuestions {
  const verbConfiguration = getVerbConfiguration();
  const categories: [VerbQuestionTypes, ProgressMeasure | undefined][] = [];

  if (verbConfiguration.gerundio) {
    categories.push(['gerundio', conjugation.gerundio]);
  }

  if (verbConfiguration.participio && conjugation.participio !== undefined) {
    const { participio } = conjugation;
    (
      ['maleSingular', 'femaleSingular', 'malePlural', 'femalePlural'] as const
    ).forEach((form) => {
      categories.push([
        { type: 'participio', subType: form },
        participio[form],
      ]);
    });
  }

  (
    [
      'indicativoPresente',
      'indicativoPreteritoImperfeito',
      'indicativoPreteritoPerfeito',
      'indicativoPreteritoMaisQuePerfeito',
      'futuroDePresente',
      'futuroDePreterito',
      'subjunctivoPresente',
      'subjunctivoPreteritoImperfeito',
      'subjunctivoFuturo',
      'infinitivoPessoal',
    ] as const
  ).forEach((form) => {
    const formProgress = conjugation[form];
    if (verbConfiguration[form] && formProgress !== undefined) {
      (['eu', 'ele', 'nós', 'eles'] as const).forEach((person) => {
        categories.push([
          { type: form, subType: person },
          formProgress[person],
        ]);
      });
    }
  });

  (['imperativoAfirmativo', 'imperativoNegativo'] as const).forEach((form) => {
    const formProgress = conjugation[form];
    if (verbConfiguration[form] && formProgress !== undefined) {
      (['ele', 'nós', 'eles'] as const).forEach((person) => {
        categories.push([
          { type: form, subType: person },
          formProgress[person],
        ]);
      });
    }
  });

  return {
    type: 'verbQuestion',
    questions: ['infinitivo', ...chooseCategories(level, categories)],
  };
}

export function determineQuestions(wordProgress: WordProgress): WordQuestions {
  const { innerProgress, level } = wordProgress;

  switch (innerProgress.type) {
    case 'noun':
      switch (innerProgress.declination.gender) {
        case 'bigender':
          return {
            type: 'declinationQuestion',
            questions: chooseCategories(level, [
              ['maleSingular', innerProgress.declination.maleSingular],
              ['femaleSingular', innerProgress.declination.femaleSingular],
              ['malePlural', innerProgress.declination.malePlural],
              ['femalePlural', innerProgress.declination.femalePlural],
            ]),
          };

        case 'male':
        case 'female':
          if (innerProgress.declination.number === 'onlyPlural') {
            return {
              type: 'singleGenderNounQuestion',
              questions: ['plural'],
            };
          }

          if (innerProgress.declination.number === 'onlySingular') {
            return {
              type: 'singleGenderNounQuestion',
              questions: ['singular'],
            };
          }

          {
            const singular =
              innerProgress.declination.gender === 'male'
                ? innerProgress.declination.maleSingular
                : innerProgress.declination.femaleSingular;
            const plural =
              innerProgress.declination.gender === 'male'
                ? innerProgress.declination.malePlural
                : innerProgress.declination.femalePlural;
            const singularLevel = singular?.current ?? Number.POSITIVE_INFINITY;
            const pluralLevel = plural?.current ?? Number.POSITIVE_INFINITY;

            let question: 'singular' | 'plural';
            if (singularLevel < pluralLevel) {
              question = 'singular';
            } else if (pluralLevel < singularLevel) {
              question = 'plural';
            } else {
              question = Math.random() >= 0.5 ? 'singular' : 'plural';
            }

            return {
              type: 'singleGenderNounQuestion',
              questions: [question],
            };
          }
      }
      break;

    case 'verb':
      return determineVerbQuestions(innerProgress.conjugation, level);

    case 'phrase':
      if (innerProgress.phrase.kind === 'fixed') {
        return {
          type: 'simpleQuestion',
          questions: undefined,
        };
      }
      return determineVerbQuestions(innerProgress.phrase.conjugation, level);

    case 'preposition':
    case 'conjunction':
    case 'adverb':
    case 'interjection':
    case 'simplePronoun':
    case 'invariantDeterminer':
    case 'numeral':
      return {
        type: 'simpleQuestion',
        questions: undefined,
      };

    case 'adjective':
    case 'fullPronoun':
    case 'determiner':
      return {
        type: 'declinationQuestion',
        questions: chooseCategories(level, [
          ['maleSingular', innerProgress.maleSingular],
          ['femaleSingular', innerProgress.femaleSingular],
          ['malePlural', innerProgress.malePlural],
          ['femalePlural', innerProgress.femalePlural],
        ]),
      };

    case 'pluralPronoun':
    case 'pluralDeterminer':
      return {
        type: 'declinationQuestion',
        questions: chooseCategories(level, [
          ['malePlural', innerProgress.malePlural],
          ['femalePlural', innerProgress.femalePlural],
        ]),
      };
  }

  throw new Error('Unreachable');
}

async function lookupWord(wordId: WordId): Promise<Lemma | undefined> {
  const wordList = await getWordList();
  return wordList.find((word) => word.wordId === wordId);
}

export async function resolveReviewWord(
  currentUnit: CurrentUnit,
): Promise<UnitItem | undefined> {
  if (currentUnit.phase !== 'review') return undefined;

  const wrongForm = currentUnit.wrongForms[0];
  if (wrongForm === undefined) return undefined;

  const word = await lookupWord(wrongForm.wordId);
  if (word === undefined) {
    throw new Error(`Word ${wrongForm.wordId} not found`);
  }

  return {
    word,
    sourceTranslation: chooseSourceTranslation(word),
    questions: wrongForm.questions,
    progress: getProgress()?.[wrongForm.wordId] ?? makeInitialProgress(word),
  };
}

export async function withReviewWord(
  currentUnit: CurrentUnit | undefined,
): Promise<CurrentUnit | undefined> {
  if (currentUnit === undefined) return undefined;
  if (currentUnit.phase !== 'review') return currentUnit;

  return {
    ...currentUnit,
    reviewWord: await resolveReviewWord(currentUnit),
  };
}

export default async function compileUnit(
  noOfWords: number,
  progress: Progress,
): Promise<Unit> {
  const now = Date.now();
  const wordIdsDueToLearn = Object.entries(progress)
    .filter(
      ([wordId, wordProgress]) =>
        /^\d+$/.test(wordId) && wordProgress.presentNextTime <= now,
    )
    .map(([wordId]) => Number(wordId));

  wordIdsDueToLearn.sort(
    (a, b) => progress[a].presentNextTime - progress[b].presentNextTime,
  );

  const unit: Unit = [];
  const addWord = (word: Lemma, wordProgress: WordProgress) => {
    unit.push({
      word,
      sourceTranslation: chooseSourceTranslation(word),
      progress: wordProgress,
      questions: determineQuestions(wordProgress),
    });
  };

  for (const wordId of wordIdsDueToLearn) {
    const word = await lookupWord(wordId);
    if (word) {
      addWord(word, progress[wordId]);
      if (unit.length >= noOfWords) {
        break;
      }
    }
  }

  if (unit.length < noOfWords) {
    const wordList = await getWordList();

    for (const word of wordList) {
      if (progress[word.wordId] === undefined) {
        addWord(word, makeInitialProgress(word));

        if (unit.length >= noOfWords) {
          break;
        }
      }
    }
  }

  return unit;
}

export async function startUnit(noOfWords: number): Promise<CurrentUnit> {
  const progress = getProgress() ?? {};
  let currentUnit = getCurrentUnit();

  if (currentUnit !== undefined) {
    return (await withReviewWord(currentUnit)) ?? currentUnit;
  }

  const unit = await compileUnit(noOfWords, progress);

  currentUnit = {
    noOfWords: unit.length,
    remainingWords: unit,
    statistics: {
      up: {},
      down: {},
      new: 0,
    },
    phase: 'learning',
    wrongForms: [],
  };

  storeCurrentUnit(currentUnit);
  removeUndoPoint();
  return currentUnit;
}

export function cancelUnit() {
  storeCurrentUnit(undefined);
  removeUndoPoint();
}
