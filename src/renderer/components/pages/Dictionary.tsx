import { useEffect, useRef, useState } from 'react';
import { Lemma } from '../../../shared/dictionary/lemma';
import { WORD_LIST_PAGE_SIZE } from '../../../shared/wordList';
import makeIpcCall from '../../helpers/ipcCall';
import WordDetails from '../WordDetails';
import type { WordDetailsItem, WordDetailsNavigation } from '../WordDetails';
import { WordListView } from './WordListView';
import { WordSearchView } from './WordSearchView';

const VIEWS = [
  { view: 'search', label: 'Word search' },
  { view: 'all', label: 'All words' },
  { view: 'recent', label: 'Recent words' },
] as const;

type DictionaryView = (typeof VIEWS)[number]['view'];

interface SelectedWord {
  item: WordDetailsItem;
  source: DictionaryView;
}

export function Dictionary() {
  const [view, setView] = useState<DictionaryView>('search');
  const [selectedWord, setSelectedWord] = useState<SelectedWord>();
  const [allWordsTotal, setAllWordsTotal] = useState<number>();
  const [recentWords, setRecentWords] = useState<Lemma[]>();
  const [isNavigating, setIsNavigating] = useState(false);
  const navigationRequest = useRef(0);

  useEffect(() => {
    let active = true;

    (async () => {
      const total = await makeIpcCall('getWordListTotal');
      if (active) setAllWordsTotal(total);
    })().catch(console.error);

    (async () => {
      const words = await makeIpcCall('getRecentWords');
      if (active) setRecentWords(words);
    })().catch(console.error);

    return () => {
      active = false;
    };
  }, []);

  const openDetails = (item: WordDetailsItem, source: DictionaryView) => {
    navigationRequest.current += 1;
    setIsNavigating(false);
    setSelectedWord({ item, source });
  };

  const closeDetails = () => {
    navigationRequest.current += 1;
    setIsNavigating(false);
    setSelectedWord(undefined);
  };

  const navigateAll = async (direction: number) => {
    if (
      selectedWord?.source !== 'all' ||
      allWordsTotal === undefined ||
      isNavigating
    ) {
      return;
    }

    const targetWordId = selectedWord.item.lemma.wordId + direction;
    if (targetWordId < 1 || targetWordId > allWordsTotal) return;

    const request = navigationRequest.current + 1;
    navigationRequest.current = request;
    setIsNavigating(true);

    try {
      const page = await makeIpcCall(
        'getWordListPage',
        Math.floor((targetWordId - 1) / WORD_LIST_PAGE_SIZE),
      );
      if (navigationRequest.current !== request) return;

      const lemma = page.items.find((word) => word.wordId === targetWordId);
      if (lemma === undefined) return;

      setSelectedWord((current) =>
        current?.source === 'all' ? { ...current, item: { lemma } } : current,
      );
    } catch (error) {
      console.error(error);
    } finally {
      if (navigationRequest.current === request) {
        setIsNavigating(false);
      }
    }
  };

  const navigateRecent = (direction: number) => {
    if (selectedWord?.source !== 'recent' || recentWords === undefined) {
      return;
    }

    const currentIndex = recentWords.findIndex(
      (word) => word.wordId === selectedWord.item.lemma.wordId,
    );
    const lemma = recentWords[currentIndex + direction];
    if (currentIndex < 0 || lemma === undefined) return;

    setSelectedWord({ item: { lemma }, source: 'recent' });
  };

  const openWordById = async (wordId: number) => {
    try {
      const [lemma] = await makeIpcCall('getWordsByIds', [wordId]);
      if (lemma === undefined) return;

      navigationRequest.current += 1;
      setIsNavigating(false);
      setSelectedWord((current) =>
        current === undefined ? current : { ...current, item: { lemma } },
      );
    } catch (error) {
      console.error(error);
    }
  };

  let navigation: WordDetailsNavigation | undefined;
  if (selectedWord?.source === 'all') {
    const selectedWordId = selectedWord.item.lemma.wordId;
    navigation = {
      hasPrevious:
        !isNavigating && allWordsTotal !== undefined && selectedWordId > 1,
      hasNext:
        !isNavigating &&
        allWordsTotal !== undefined &&
        selectedWordId < allWordsTotal,
      onPrevious: () => {
        navigateAll(-1).catch(console.error);
      },
      onNext: () => {
        navigateAll(1).catch(console.error);
      },
    };
  } else if (selectedWord?.source === 'recent') {
    const currentIndex =
      recentWords === undefined
        ? -1
        : recentWords.findIndex(
            (word) => word.wordId === selectedWord.item.lemma.wordId,
          );
    navigation = {
      hasPrevious: !isNavigating && currentIndex > 0,
      hasNext:
        !isNavigating &&
        recentWords !== undefined &&
        currentIndex >= 0 &&
        currentIndex < recentWords.length - 1,
      onPrevious: () => {
        navigateRecent(-1);
      },
      onNext: () => {
        navigateRecent(1);
      },
    };
  }

  return (
    <>
      <div className="flex h-screen items-center justify-center px-4 pb-4 pt-14">
        <div className="flex h-[80vh] max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-md bg-slate-300 bg-opacity-80 shadow-xl">
          <div className="shrink-0 border-b border-slate-400/40 px-6 py-4">
            <div
              role="tablist"
              aria-label="Dictionary views"
              className="flex flex-wrap gap-1 rounded-lg bg-slate-400/60 p-1"
            >
              {VIEWS.map(({ view: targetView, label }) => (
                <button
                  key={targetView}
                  type="button"
                  role="tab"
                  aria-selected={view === targetView}
                  className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
                    view === targetView
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-800 hover:bg-slate-300'
                  }`}
                  onClick={() => setView(targetView)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {view === 'search' && (
            <WordSearchView onSelect={(item) => openDetails(item, 'search')} />
          )}
          {view === 'all' && (
            <WordListView
              key="all"
              mode="all"
              onSelect={(item) => openDetails(item, 'all')}
              focusedWordId={
                selectedWord?.source === 'all'
                  ? selectedWord.item.lemma.wordId
                  : undefined
              }
            />
          )}
          {view === 'recent' && (
            <WordListView
              key="recent"
              mode="recent"
              onSelect={(item) => openDetails(item, 'recent')}
              focusedWordId={undefined}
            />
          )}
        </div>
      </div>

      {selectedWord !== undefined && (
        <WordDetails
          item={selectedWord.item}
          navigation={navigation}
          onOpenWord={(wordId) => {
            openWordById(wordId).catch(console.error);
          }}
          onClose={closeDetails}
        />
      )}
    </>
  );
}
