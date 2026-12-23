import { extractDateString } from '../shared/date';
import { selectQuestion } from '../shared/questions';
import {
  AnswerResult,
  CurrentUnit,
  UnitItem,
  WordProgress,
  WrongForm,
} from '../shared/unit';
import { getAlgorithmConfiguration } from './configuration';
import {
  determinRanking,
  getLowestLevel,
  isAnswerCorrect,
  updateProgress,
} from './progress';
import {
  getCurrentAnswers,
  getCurrentUnit,
  getDailyRanking,
  getProgress,
  removeUndoPoint,
  storeCurrentAnswers,
  storeCurrentUnit,
  storeDailyRanking,
  storeProgress,
  storeUndoPoint,
  undo,
} from './store';
import { resolveReviewWord, withReviewWord } from './unit';

function getWrongForms(currentWord: UnitItem, answers: string[]): WrongForm[] {
  const wrongForms: WrongForm[] = [];

  answers.forEach((answer, index) => {
    const { isCorrect } = isAnswerCorrect(currentWord, index, answer);
    if (!isCorrect) {
      wrongForms.push({
        wordId: currentWord.word.wordId,
        questions: selectQuestion(currentWord.questions, index),
      });
    }
  });

  return wrongForms;
}

async function submitReviewAnswer(
  currentUnit: CurrentUnit,
  answer: string,
): Promise<AnswerResult> {
  const currentWord = await resolveReviewWord(currentUnit);
  if (currentWord === undefined) {
    throw new Error('Not word left in this unit');
  }

  const answerIsCorrect = isAnswerCorrect(currentWord, 0, answer);
  const newCurrentUnit: CurrentUnit = {
    ...currentUnit,
    wrongForms: [...currentUnit.wrongForms],
  };

  if (answerIsCorrect.isCorrect) {
    newCurrentUnit.wrongForms.shift();
  } else {
    const wrongForm = newCurrentUnit.wrongForms.shift();
    if (wrongForm === undefined) {
      throw new Error('Not word left in this unit');
    }
    newCurrentUnit.wrongForms.push(wrongForm);
  }

  if (newCurrentUnit.wrongForms.length === 0) {
    newCurrentUnit.phase = 'complete';
  }

  removeUndoPoint();
  storeCurrentAnswers([]);
  storeCurrentUnit(newCurrentUnit);

  return {
    newCurrentUnit: (await withReviewWord(newCurrentUnit)) ?? newCurrentUnit,
    newCurrentAnswers: [],
    givenAnswer: answer,
    canUndo: false,
    ...answerIsCorrect,
  };
}

export default async function submitAnswer(
  answer: string,
): Promise<AnswerResult> {
  const currentUnit = getCurrentUnit();
  if (!currentUnit) throw new Error('Not currently in a unit');

  if (currentUnit.phase === 'review') {
    return submitReviewAnswer(currentUnit, answer);
  }

  if (currentUnit.phase === 'complete') {
    throw new Error('Unit is already complete');
  }

  const currentWord = currentUnit.remainingWords[0];
  if (currentWord === undefined) throw new Error('Not word left in this unit');

  storeUndoPoint();
  let currentAnswers = getCurrentAnswers() ?? [];

  const answerIsCorrect = isAnswerCorrect(
    currentWord,
    currentAnswers.length,
    answer,
  );

  currentAnswers = [...currentAnswers, answer];
  storeCurrentAnswers(currentAnswers);

  // if the first answer is wrong, then it would be too easy to answer
  // the other questions as the lemma will already be revealed at this point
  const isFirstAnswerAndWrong =
    currentAnswers.length === 1 && !answerIsCorrect.isCorrect;
  const isNotYetLastQuestion =
    currentAnswers.length < (currentWord.questions.questions?.length ?? 1);

  if (isNotYetLastQuestion && !isFirstAnswerAndWrong) {
    return {
      newCurrentUnit: currentUnit,
      newCurrentAnswers: currentAnswers,
      givenAnswer: answer,
      canUndo: true,
      ...answerIsCorrect,
    };
  }

  const newInnerProgress = updateProgress(currentWord, currentAnswers);
  const newLevel = getLowestLevel(newInnerProgress);

  const { firstLevelPeriodInDays, growthBase } = getAlgorithmConfiguration();

  const maxDelayDays = firstLevelPeriodInDays * growthBase ** (newLevel - 1);
  const maxDelayMs = maxDelayDays * 1000 * 3600 * 24;
  const minDelayMs = 0.7 * maxDelayMs;
  const delay = Math.round(
    minDelayMs + Math.random() * (maxDelayMs - minDelayMs),
  );

  const newProgress: WordProgress = {
    innerProgress: newInnerProgress,
    level: newLevel,
    presentNextTime: Date.now() + delay,
  };

  const progress = getProgress() ?? {};
  const previousLevel = progress[currentWord.word.wordId]?.level;

  progress[currentWord.word.wordId] = newProgress;
  storeProgress(progress);

  const dailyRankings = getDailyRanking() ?? {};
  const ranking = determinRanking(progress);
  const dateString = extractDateString(new Date(), 'local');
  dailyRankings[dateString] = ranking;
  storeDailyRanking(dailyRankings);

  const newCurrentUnit: CurrentUnit = {
    ...currentUnit,
    remainingWords: [...currentUnit.remainingWords],
    wrongForms: [...currentUnit.wrongForms],
  };
  const wrongForms = getWrongForms(currentWord, currentAnswers);
  newCurrentUnit.remainingWords.shift();
  newCurrentUnit.wrongForms.push(...wrongForms);

  if (previousLevel === undefined) {
    newCurrentUnit.statistics.new += 1;
  } else if (previousLevel < newLevel) {
    const key = `${previousLevel}->${newLevel}`;
    newCurrentUnit.statistics.up[key] =
      (newCurrentUnit.statistics.up[key] ?? 0) + 1;
  } else if (previousLevel > newLevel) {
    const key = `${previousLevel}->${newLevel}`;
    newCurrentUnit.statistics.down[key] =
      (newCurrentUnit.statistics.down[key] ?? 0) + 1;
  }

  if (newCurrentUnit.remainingWords.length === 0) {
    if (newCurrentUnit.wrongForms.length > 0) {
      newCurrentUnit.phase = 'review';
    } else {
      newCurrentUnit.phase = 'complete';
    }
  }

  currentAnswers = [];
  storeCurrentAnswers(currentAnswers);

  storeCurrentUnit(newCurrentUnit);
  return {
    newCurrentUnit: (await withReviewWord(newCurrentUnit)) ?? newCurrentUnit,
    newCurrentAnswers: currentAnswers,
    givenAnswer: answer,
    canUndo: true,
    ...answerIsCorrect,
  };
}

export async function undoAnswer(): Promise<{
  currentUnit: CurrentUnit | undefined;
  currentAnswers: string[] | undefined;
}> {
  undo();

  return {
    currentUnit: await withReviewWord(getCurrentUnit()),
    currentAnswers: getCurrentAnswers(),
  };
}
