/* eslint-disable @typescript-eslint/require-await */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { BrowserWindow, dialog, ipcMain } from 'electron';

import { getAudioClip } from './audio';
import {
  getCurrentAnswers,
  getCurrentUnit,
  getDailyRanking,
  loadAllStorage,
  resetAllStorage,
} from './store';
import { cancelUnit, startUnit, withReviewWord } from './unit';
import submitAnswer, { undoAnswer } from './answers';
import { getStatistics } from './progress';
import { openDevTools } from './mainWindow';
import { getRecentWords, touchRecentWord } from './recentWords';
import { searchWord } from './search';
import { getSettings, setDataDirectory } from './settings';
import {
  getUsageState,
  loadUsageAnnotations,
  setUsageAnnotation,
} from './usage';
import {
  getTranslationOverridesState,
  loadTranslationOverrides,
  resetTranslationOverride,
  setTranslationOverride,
} from './translations';
import {
  getWordListPage,
  getWordListTotal,
  getWordsByIds,
} from './wordlist/pages';

export default function setupIpc() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ipcMain.handle('invoke', async (_, tag: string, args: any): Promise<any> => {
    switch (tag) {
      case 'getCurrentUnit':
        return {
          currentUnit: await withReviewWord(getCurrentUnit()),
          currentAnswers: getCurrentAnswers(),
        };

      case 'startUnit':
        return startUnit(args[0]);

      case 'getStatistics':
        return getStatistics();

      case 'cancelUnit':
        return cancelUnit();

      case 'submitAnswer':
        return submitAnswer(args[0]);

      case 'undoAnswer':
        return undoAnswer();

      case 'resetAllStorage':
        return resetAllStorage();

      case 'loadAllStorage':
        return loadAllStorage();

      case 'loadDailyRanking':
        return getDailyRanking();

      case 'searchWord':
        return searchWord(args[0], args[1]);

      case 'getWordListPage':
        return getWordListPage(args[0]);

      case 'getWordListTotal':
        return getWordListTotal();

      case 'getWordsByIds':
        return getWordsByIds(args[0]);

      case 'getRecentWords':
        return getRecentWords();

      case 'touchRecentWord':
        return touchRecentWord(args[0]);

      case 'getSettings':
        return getSettings();

      case 'setDataDirectory': {
        const settings = setDataDirectory(args[0]);
        loadUsageAnnotations();
        loadTranslationOverrides();
        return settings;
      }

      case 'chooseDataDirectory': {
        const window = BrowserWindow.getFocusedWindow();
        const result = window
          ? await dialog.showOpenDialog(window, {
              properties: ['openDirectory', 'createDirectory'],
            })
          : await dialog.showOpenDialog({
              properties: ['openDirectory', 'createDirectory'],
            });
        return result.canceled ? undefined : result.filePaths[0];
      }

      case 'getUsageAnnotations':
        return getUsageState();

      case 'setUsageAnnotation':
        return setUsageAnnotation(args[0], args[1]);

      case 'getTranslationOverrides':
        return getTranslationOverridesState();

      case 'setTranslationOverride':
        return setTranslationOverride(args[0], args[1], args[2]);

      case 'resetTranslationOverride':
        return resetTranslationOverride(args[0], args[1]);

      case 'getAudioClip':
        return getAudioClip(args[0]);

      case 'openDevTools':
        return openDevTools();

      default:
        return undefined;
    }
  });
}
