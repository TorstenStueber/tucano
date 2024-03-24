import { AnswerResult, CurrentUnit, WordProgress } from '../shared/unit';
import { getLowestLevel, isAnswerCorrect, updateProgress } from './progress';
import {
  getCurrentAnswers,
  getCurrentUnit,
  getProgress,
  storeCurrentAnswers,
  storeCurrentUnit,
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

  if (currentAnswers.length < (currentWord.questions.questions?.length ?? 1)) {
    return {
      newCurrentUnit: currentUnit,
      newCurrentAnswers: currentAnswers,
      givenAnswer: answer,
      ...answerIsCorrect,
    };
  }

  const newInnerProgress = updateProgress(currentWord, currentAnswers);
  const newLevel = getLowestLevel(newInnerProgress);

  const maxDelayDays = 2 ** (newLevel - 1);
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
