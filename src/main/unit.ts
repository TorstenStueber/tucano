import { Lemma, WordId } from '../shared/dictionary/lemma';
import { VerbQuestionTypes, WordQuestions } from '../shared/questions';
import {
  CurrentUnit,
  Progress,
  ProgressMeasure,
  Unit,
  WordProgress,
} from '../shared/unit';
import { getVerbConfiguration } from './configuration';
import { makeInitialProgress } from './progress';
import {
  getCurrentUnit,
  getProgress,
  removeUndoPoint,
  storeCurrentUnit,
} from './store';

import getWordList from './wordlist';

function shuffle<S>(array: S[]): S[] {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
}

function chooseCategories<S>(
  minimumLevel: number,
  categories: [S, ProgressMeasure | undefined][],
): S[] {
  let selected = 0;

  const shuffledCategories = shuffle(categories);

  return shuffledCategories
    .filter(([, level]) => {
      if (level === undefined) return false;

      const select =
        Math.random() + selected / 5 < 1.7 ** (minimumLevel - level.current);
      if (select) selected += 1;
      return select;
    })
    .map(([category]) => category);
}

function determineQuestions(wordProgress: WordProgress): WordQuestions {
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
          return {
            type: 'singleGenderNounQuestion',
            questions: Math.random() >= 0.5 ? ['singular'] : ['plural'],
          };
      }
      break;

    case 'verb':
      {
        const verbConfiguration = getVerbConfiguration();
        const categories: [VerbQuestionTypes, ProgressMeasure | undefined][] = [
          ['infinitivo', innerProgress.conjugation.infinitivo],
        ];

        if (verbConfiguration.gerundio) {
          categories.push(['gerundio', innerProgress.conjugation.gerundio]);
        }

        if (
          verbConfiguration.participio &&
          innerProgress.conjugation.participio !== undefined
        ) {
          const { participio } = innerProgress.conjugation;
          (
            [
              'maleSingular',
              'femaleSingular',
              'malePlural',
              'femalePlural',
            ] as const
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
          const formProgress = innerProgress.conjugation[form];
          if (verbConfiguration[form] && formProgress !== undefined) {
            (['eu', 'ele', 'nós', 'eles'] as const).forEach((person) => {
              categories.push([
                { type: form, subType: person },
                formProgress[person],
              ]);
            });
          }
        });

        (['imperativoAfirmativo', 'imperativoNegativo'] as const).forEach(
          (form) => {
            const formProgress = innerProgress.conjugation[form];
            if (verbConfiguration[form] && formProgress !== undefined) {
              (['ele', 'nós', 'eles'] as const).forEach((person) => {
                categories.push([
                  { type: form, subType: person },
                  formProgress[person],
                ]);
              });
            }
          },
        );

        return {
          type: 'verbQuestion',
          questions: chooseCategories(level, categories),
        };
      }
      break;

    case 'preposition':
    case 'conjunction':
    case 'adverb':
    case 'interjection':
    case 'simplePronoun':
    case 'numeral':
      return {
        type: 'simpleQuestion',
        questions: undefined,
      };

    case 'article':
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

export default async function compileUnit(
  noOfWords: number,
  progress: Progress,
): Promise<Unit> {
  const now = Date.now();
  const wordIdsDueToLearn = Object.entries(progress)
    .filter(([, wordProgress]) => wordProgress.presentNextTime <= now)
    .map(([wordId]) => wordId);

  wordIdsDueToLearn.sort(
    (a, b) => progress[a].presentNextTime - progress[b].presentNextTime,
  );

  const unit: Unit = [];
  const addWord = (word: Lemma, wordProgress: WordProgress) => {
    unit.push({
      word,
      sourceTranslation: Math.random() >= 0.5 ? 'english' : 'german',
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
    return currentUnit;
  }

  const unit = await compileUnit(noOfWords, progress);

  currentUnit = {
    unit,
    remainingWords: unit,
  };

  storeCurrentUnit(currentUnit);
  removeUndoPoint();
  return currentUnit;
}

export function cancelUnit() {
  storeCurrentUnit(undefined);
  removeUndoPoint();
}
