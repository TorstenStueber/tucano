import { useEffect, useState } from 'react';
import makeIpcCall from '../../helpers/ipcCall';
import { ReverseIndexItem } from '../../../shared/dictionary';
import { describeWordType } from '../../helpers/words';
import { describeInflectionType } from '../../helpers/inflections';
import WordDetails from '../WordDetails';

const MAX_RESULTS = 30;

function MatchItem({
  item,
  onSelect,
}: {
  item: ReverseIndexItem;
  onSelect: (item: ReverseIndexItem) => void;
}) {
  const inflectionType = describeInflectionType(item.inflectionType);
  return (
    <button
      type="button"
      className="group flex w-full items-start justify-between gap-4 rounded-md bg-slate-100 px-4 py-3 text-left transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-600"
      onClick={() => onSelect(item)}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-900">{item.word}</span>
          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">
            {describeWordType(item.lemma)}
          </span>
        </div>
        {inflectionType !== undefined && (
          <div className="mt-0.5 break-words text-sm text-slate-600">
            {inflectionType} of{' '}
            <span className="font-medium italic">{item.lemma.word}</span>
          </div>
        )}
      </div>
      <span
        aria-hidden="true"
        className="mt-0.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5"
      >
        ›
      </span>
    </button>
  );
}

export function ViewWord() {
  const [word, setWord] = useState<string>('');
  const [results, setResults] = useState<ReverseIndexItem[]>([]);
  const [noOfMatches, setNoOfMatches] = useState<number>(0);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [selectedItem, setSelectedItem] = useState<ReverseIndexItem>();

  useEffect(() => {
    const query = word.trim();
    if (query.length === 0) {
      setResults([]);
      setNoOfMatches(0);
      setIsSearching(false);
      return undefined;
    }

    let active = true;
    setIsSearching(true);
    (async () => {
      const result = await makeIpcCall('searchWord', query, MAX_RESULTS);
      if (!active) return;
      setResults(result.initialList);
      setNoOfMatches(result.noOMatches);
      setIsSearching(false);
    })().catch((error) => {
      if (active) {
        console.error(error);
        setIsSearching(false);
      }
    });

    return () => {
      active = false;
    };
  }, [word]);

  const query = word.trim();
  let status = '';
  if (query.length > 0) {
    if (isSearching) {
      status = 'Searching…';
    } else if (noOfMatches === 0) {
      status = `No matches for “${query}”.`;
    } else if (noOfMatches > results.length) {
      status = `Showing first ${results.length} of ${noOfMatches} matches. Refine your search to see more.`;
    } else {
      status = `${noOfMatches} ${noOfMatches === 1 ? 'match' : 'matches'}`;
    }
  }

  return (
    <>
      <div className="flex h-screen items-center justify-center px-4 pb-4 pt-14">
        <div className="flex h-[80vh] max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-md bg-slate-300 bg-opacity-80 shadow-xl">
          <div className="shrink-0 border-b border-slate-400/40 px-6 py-4">
            <div className="mt-1.5">
              <label htmlFor="word-search-input" className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Word search
                </span>
                <input
                  id="word-search-input"
                  spellCheck="false"
                  autoFocus
                  placeholder="Search a word or inflected form…"
                  className="mt-1.5 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-lg shadow-inner focus:border-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500/40"
                  value={word}
                  onChange={(event) => setWord(event.target.value)}
                />
              </label>
            </div>
            {query.length > 0 && (
              <div className="mt-2 text-sm text-slate-600">{status}</div>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
            {query.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-slate-600">
                <div className="text-base font-medium">
                  Search the dictionary
                </div>
                <div className="mt-1 text-sm">
                  Type a Portuguese word or inflected form to see matching
                  entries.
                </div>
              </div>
            ) : isSearching ? (
              <div className="space-y-2" aria-hidden="true">
                {[0, 1, 2].map((index) => (
                  <div
                    // eslint-disable-next-line react/no-array-index-key
                    key={index}
                    className="h-16 animate-pulse rounded-md bg-slate-200/70"
                  />
                ))}
              </div>
            ) : results.length === 0 ? (
              <div className="text-center text-slate-600">
                <div className="font-medium">No matching words</div>
                <div className="mt-1 text-sm">
                  Try a different spelling or a shorter form.
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {results.map((result) => {
                  const key =
                    result.lemma.wordId +
                    result.lemma.type +
                    JSON.stringify(result.inflectionType);
                  return (
                    <MatchItem
                      key={key}
                      item={result}
                      onSelect={setSelectedItem}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedItem !== undefined && (
        <WordDetails
          item={selectedItem}
          onClose={() => setSelectedItem(undefined)}
        />
      )}
    </>
  );
}
