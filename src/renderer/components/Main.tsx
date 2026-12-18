import { useCallback, useEffect, useState } from 'react';

import { useUnitContext } from '../contexts/unit';
import makeIpcCall from '../helpers/ipcCall';
import BackgroundSwitch from './BackgroundSwitch';
import { useBackgroundImageContext } from '../contexts/backgroundImage';
import { Default } from './pages/Default';
import Settings from './pages/Settings';
import { ViewWord } from './pages/ViewWord';

type Page = 'default' | 'viewWord' | 'settings';

const PAGES: { page: Page; label: string }[] = [
  { page: 'default', label: 'Home' },
  { page: 'viewWord', label: 'Word search' },
  { page: 'settings', label: 'Settings' },
];

export default function Main() {
  const { currentUnit, cancelUnit, loadAllStorage } = useUnitContext();

  const [page, setPage] = useState<Page>('default');

  const { switchBackground } = useBackgroundImageContext();

  useEffect(() => {
    switchBackground();
  }, [!!currentUnit]);

  const startDebug = useCallback(() => {
    (async () => {
      await makeIpcCall('openDevTools');
      loadAllStorage();
    })().catch(console.error);
  }, [loadAllStorage]);

  let component;
  switch (page) {
    case 'default':
      component = <Default />;
      break;

    case 'viewWord':
      component = <ViewWord />;
      break;

    case 'settings':
      component = <Settings />;
      break;
  }

  return (
    <div className="relative min-h-screen w-full">
      <BackgroundSwitch />
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-3 pt-2 sm:px-4">
        {currentUnit ? (
          <>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-slate-200/80 px-3 py-1.5 text-sm font-semibold text-slate-700">
                Unit training
              </span>
              {currentUnit.phase === 'review' && (
                <span className="rounded-full bg-amber-300/80 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                  Review
                </span>
              )}
            </div>
            <button
              type="button"
              className="rounded-md bg-slate-400 px-3 py-2 text-sm font-semibold transition-colors hover:bg-slate-300"
              onClick={() => cancelUnit()}
            >
              Exit session
            </button>
          </>
        ) : (
          <>
            <nav
              aria-label="Screens"
              className="flex items-center gap-1 rounded-lg bg-slate-400/80 p-1"
            >
              {PAGES.map(({ page: targetPage, label }) => (
                <button
                  key={targetPage}
                  type="button"
                  aria-current={page === targetPage ? 'page' : undefined}
                  className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
                    page === targetPage
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-800 hover:bg-slate-300'
                  }`}
                  onClick={() => setPage(targetPage)}
                >
                  {label}
                </button>
              ))}
            </nav>
            <button
              type="button"
              className="rounded-md bg-slate-200/80 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              onClick={startDebug}
            >
              Debug
            </button>
          </>
        )}
      </header>
      {component}
    </div>
  );
}
