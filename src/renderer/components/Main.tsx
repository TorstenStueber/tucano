import { useCallback, useEffect } from 'react';

import { useUnitContext } from '../contexts/unit';
import WordQuestion from './WordQuestion';

import logo from '../../../assets/logo.png';
import Overview from './Overview';
import makeIpcCall from '../helpers/ipcCall';
import BackgroundSwitch from './BackgroundSwitch';
import { useBackgroundImageContext } from '../contexts/backgroundImage';

export default function Main() {
  const { currentUnit, resetAllStorage, loadAllStorage, cancelUnit } =
    useUnitContext();

  const { switchBackground } = useBackgroundImageContext();

  const startDebug = useCallback(() => {
    (async () => {
      await makeIpcCall('openDevTools');
      loadAllStorage();
    })().catch(console.error);
  }, [loadAllStorage]);

  useEffect(() => {
    switchBackground();
  }, [!!currentUnit]);

  return (
    <div>
      <div className="w-screen min-h-screen bg-cover bg-fixed relative">
        <BackgroundSwitch />
        <div>
          {1 + 1 === 0 && (
            <button
              type="button"
              className="w-24 h-20 bg-slate-400"
              onClick={() => resetAllStorage()}
            >
              Debug
            </button>
          )}
        </div>

        {!currentUnit && (
          <div className="text-center text-9xl font-bold text-transparent pb-10 pt-10  text-white flex items-center justify-center drop-shadow-md shadow-black	">
            <img src={logo} alt="toucan" className="h-48" />
          </div>
        )}
        {currentUnit ? <WordQuestion /> : <Overview />}
        {currentUnit && (
          <div className="absolute top-2 right-3">
            <button
              type="button"
              className="p-2 mt-3 block bg-slate-400 mx-auto rounded-md hover:bg-slate-300 hover:scale-110 transition-all"
              onClick={() => cancelUnit()}
            >
              Quit Unit
            </button>
          </div>
        )}
        <div className="absolute top-2 left-3">
          <button
            type="button"
            className="p-2 mt-3 block bg-slate-400 mx-auto rounded-md hover:bg-slate-300 hover:scale-110 transition-all"
            onClick={() => startDebug()}
          >
            Debug
          </button>
        </div>
      </div>
    </div>
  );
}
