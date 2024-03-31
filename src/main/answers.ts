import { extractDateString } from '../shared/date';
import { AnswerResult, CurrentUnit, WordProgress } from '../shared/unit';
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
  storeCurrentAnswers,
  storeCurrentUnit,
  storeDailyRanking,
  storeProgress,
  storeUndoPoint,
  undo,
} from './store';

export default function submitAnswer(answer: string): AnswerResult {
  const currentUnit = getCurrentUnit();
  if (!currentUnit) throw new Error('Not currently in a unit');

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
  progress[currentWord.word.wordId] = newProgress;
  storeProgress(progress);

  const dailyRankings = getDailyRanking() ?? {};
  const ranking = determinRanking(progress);
  const dateString = extractDateString(new Date(), 'local');
  dailyRankings[dateString] = ranking;
  storeDailyRanking(dailyRankings);

  const newCurrentUnit = {
    ...currentUnit,
    remainingWors: [...currentUnit.remainingWords],
  };
  newCurrentUnit.remainingWords.shift();

  currentAnswers = [];
  storeCurrentAnswers(currentAnswers);

  storeCurrentUnit(newCurrentUnit);
  return {
    newCurrentUnit,
    newCurrentAnswers: currentAnswers,
    givenAnswer: answer,
    ...answerIsCorrect,
  };
}

export function undoAnswer(): {
  currentUnit: CurrentUnit | undefined;
  currentAnswers: string[] | undefined;
} {
  undo();

  return { currentUnit: getCurrentUnit(), currentAnswers: getCurrentAnswers() };
}
