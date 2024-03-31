import { useCallback, useEffect, useState } from 'react';
import createContextAndProvider from '.';

import { CurrentUnit } from '../../shared/unit';
import makeIpcCall from '../helpers/ipcCall';
import { WordVariant } from '../../shared/dictionary/lemma';

const useUnit = () => {
  const [currentUnit, setCurrentUnit] = useState<CurrentUnit | undefined>();
  const [currentAnswers, setCurrentAnswers] = useState<string[] | undefined>();
  const [previousAnswerWasCorrect, setPreviousAnswerWasCorrect] = useState<
    boolean | undefined
  >();
  const [correctPreviousAnswer, setCorrectPreviousAnswer] = useState<
    WordVariant | undefined
  >();
  const [previousGivenAnswer, setPreviousGivenAnswer] = useState<
    string | undefined
  >();

  useEffect(() => {
    (async () => {
      const { currentUnit: unit, currentAnswers: answers } =
        await makeIpcCall('getCurrentUnit');
      setCurrentUnit(unit);
      setCurrentAnswers(answers);
    })().catch(console.error);
  }, []);

  const startUnit = useCallback((noOfWords: number) => {
    (async () => {
      const unit = await makeIpcCall('startUnit', noOfWords);
      setCurrentUnit(unit);
      setPreviousAnswerWasCorrect(undefined);
    })().catch(console.error);
  }, []);

  const cancelUnit = useCallback(() => {
    (async () => {
      await makeIpcCall('cancelUnit');
      setCurrentUnit(undefined);
      setPreviousAnswerWasCorrect(undefined);
    })().catch(console.error);
  }, []);

  const resetAllStorage = useCallback(() => {
    (async () => {
      await makeIpcCall('resetAllStorage');
      setCurrentUnit(undefined);
    })().catch(console.error);
  }, []);

  const submitAnswer = useCallback((answer: string) => {
    (async () => {
      const {
        correctAnswers,
        isCorrect,
        newCurrentUnit,
        newCurrentAnswers,
        givenAnswer,
      } = await makeIpcCall('submitAnswer', answer);

      setCurrentUnit(newCurrentUnit);
      setCurrentAnswers(newCurrentAnswers);
      setPreviousAnswerWasCorrect(isCorrect);
      setPreviousGivenAnswer(givenAnswer);
      setCorrectPreviousAnswer(correctAnswers);
    })().catch(console.error);
  }, []);

  const undoAnswer = useCallback(() => {
    (async () => {
      const result = await makeIpcCall('undoAnswer');

      setCurrentUnit(result.currentUnit);
      setCurrentAnswers(result.currentAnswers);
      setPreviousAnswerWasCorrect(undefined);
      setCorrectPreviousAnswer(undefined);
      setPreviousGivenAnswer(undefined);
    })().catch(console.error);
  }, []);

  const loadAllStorage = useCallback(() => {
    (async () => {
      const storage = await makeIpcCall('loadAllStorage');

      console.log(JSON.stringify(storage, null, 2));
    })().catch(console.error);
  }, []);

  return {
    currentUnit,
    previousAnswerWasCorrect,
    correctPreviousAnswer,
    currentAnswers,
    previousGivenAnswer,
    startUnit,
    cancelUnit,
    submitAnswer,
    undoAnswer,
    resetAllStorage,
    loadAllStorage,
  };
};

const { useContext, Provider } = createContextAndProvider(useUnit);
export const useUnitContext = useContext;
export const UnitProvider = Provider;
