/* eslint-disable @typescript-eslint/require-await */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { ipcMain } from 'electron';

import {
  getCurrentAnswers,
  getCurrentUnit,
  getDailyRanking,
  loadAllStorage,
  resetAllStorage,
} from './store';
import { cancelUnit, startUnit } from './unit';
import submitAnswer, { undoAnswer } from './answers';
import { getStatistics } from './progress';
import { openDevTools } from './mainWindow';

export default function setupIpc() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ipcMain.handle('invoke', async (_, tag: string, args: any): Promise<any> => {
    switch (tag) {
      case 'getCurrentUnit':
        return {
          currentUnit: getCurrentUnit(),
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

      case 'openDevTools':
        return openDevTools();

      default:
        return undefined;
    }
  });
}
