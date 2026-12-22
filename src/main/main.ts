/* eslint-disable @typescript-eslint/require-await */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/strict-boolean-expressions */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-var-requires */
/* eslint-disable @typescript-eslint/no-floating-promises */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint global-require: off, no-console: off, promise/always-return: off */

/**
 * This module executes inside of electron's main process. You can start
 * electron renderer process from here and communicate with the other processes
 * through IPC.
 *
 * When running `npm run build` or `npm run build:main`, this file is compiled to
 * `./src/main.js` using webpack. This gives us some performance wins.
 */

import { join } from 'path';

import { app, dialog } from 'electron';
import setupIpc from './ipc';
import { createWindow, doesMainWindowExist } from './mainWindow';
import { loadTranslationOverrides } from './translations';
import { loadUsageAnnotations } from './usage';
import { getWordListLoadError } from './wordlist';

if (process.env.NODE_ENV === 'production') {
  const sourceMapSupport = require('source-map-support');
  sourceMapSupport.install();
}

/**
 * Add event listeners...
 */

app.on('window-all-closed', () => {
  // Respect the OSX convention of having the application in memory even
  // after all windows have been closed
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app
  .whenReady()
  .then(async () => {
    const wordListError = await getWordListLoadError();
    if (wordListError !== undefined) {
      dialog.showErrorBox('Dictionary load error', wordListError);
      app.quit();
      return;
    }

    setupIpc();
    loadUsageAnnotations();
    loadTranslationOverrides();
    createWindow();
    app.on('activate', () => {
      // On macOS it's common to re-create a window in the app when the
      // dock icon is clicked and there are no other windows open.
      if (!doesMainWindowExist()) createWindow();
    });
  })
  .catch(console.log);

app.setAboutPanelOptions({
  applicationName: 'Tucano',
  applicationVersion: 'Version 0.0.1',
  version: 'v0.0.1',
  credits: 'Torsten Stüber',
  iconPath: join(__dirname, '../../assets/icons/512x512.png'),
  // copyright: 'Torsten Stüber',
});
