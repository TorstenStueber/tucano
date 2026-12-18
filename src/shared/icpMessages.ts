import { ReverseIndexItem } from './dictionary';
import { WordId } from './dictionary/lemma';
import { AudioClipRequest, AudioClipResult } from './audio';
import { Settings } from './settings';
import {
  AnswerResult,
  CurrentUnit,
  DailyRanking,
  Progress,
  Statistics,
} from './unit';
import { UsageState } from './usage';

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

  searchWord: {
    input: [string, number];
    output: { initialList: ReverseIndexItem[]; noOMatches: number };
  };

  getSettings: {
    input: [];
    output: Settings;
  };

  setDataDirectory: {
    input: [string];
    output: Settings;
  };

  chooseDataDirectory: {
    input: [];
    output: string | undefined;
  };

  getUsageAnnotations: {
    input: [];
    output: UsageState;
  };

  setUsageAnnotation: {
    input: [WordId, string];
    output: UsageState;
  };

  getAudioClip: {
    input: [AudioClipRequest];
    output: AudioClipResult;
  };

  openDevTools: {
    input: [];
    output: undefined;
  };
};
