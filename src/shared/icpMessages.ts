import {
  AnswerResult,
  CurrentUnit,
  DailyRanking,
  Progress,
  Statistics,
} from './unit';

export type IpcMessages = {
  getCurrentUnit: {
    input: [];
    output: {
      currentUnit: CurrentUnit | undefined;
      currentAnswers: string[] | undefined;
    };
  };

  startUnit: {
    input: [number];
    output: CurrentUnit;
  };

  getStatistics: {
    input: [];
    output: Statistics;
  };

  cancelUnit: {
    input: [];
    output: undefined;
  };

  submitAnswer: {
    input: [string];
    output: AnswerResult;
  };

  undoAnswer: {
    input: [];
    output: {
      currentUnit: CurrentUnit | undefined;
      currentAnswers: string[] | undefined;
    };
  };

  resetAllStorage: {
    input: [];
    output: undefined;
  };

  loadAllStorage: {
    input: [];
    output: {
      currentUnit: CurrentUnit | undefined;
      progress: Progress | undefined;
      currentAnswers: string[] | undefined;
      dailyRanking: DailyRanking | undefined;
    };
  };

  loadDailyRanking: {
    input: [];
    output: DailyRanking | undefined;
  };

  openDevTools: {
    input: [];
    output: undefined;
  };
};
