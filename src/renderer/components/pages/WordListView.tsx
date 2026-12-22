import { useEffect, useRef, useState } from 'react';
import { Lemma } from '../../../shared/dictionary/lemma';
import { WORD_LIST_PAGE_SIZE, WordListPage } from '../../../shared/wordList';
import makeIpcCall from '../../helpers/ipcCall';
import { describeWordType } from '../../helpers/words';
import type { WordDetailsItem } from '../WordDetails';

function LemmaRow({
  lemma,
  onSelect,
  showWordId,
}: {
  lemma: Lemma;
  onSelect: (item: WordDetailsItem) => void;
  showWordId: boolean;
}) {
  return (
    <button
      type="button"
      className="group flex w-full items-start justify-between gap-4 rounded-md bg-slate-100 px-4 py-3 text-left transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-600"
      onClick={() => onSelect({ lemma })}
    >
      <div className="flex min-w-0 items-baseline gap-3">
        {showWordId && (
          <span className="w-12 shrink-0 text-right font-mono text-sm tabular-nums text-slate-600">
            {lemma.wordId}
          </span>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-900">{lemma.word}</span>
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">
              {describeWordType(lemma)}
            </span>
          </div>
        </div>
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

function LoadingRows() {
  return (
    <div className="space-y-2" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => (
        <div
          // eslint-disable-next-line react/no-array-index-key
          key={index}
          className="h-16 animate-pulse rounded-md bg-slate-200/70"
        />
      ))}
    </div>
  );
}

export function WordListView({
  mode,
  onSelect,
  focusedWordId,
}: {
  mode: 'all' | 'recent';
  onSelect: (item: WordDetailsItem) => void;
  focusedWordId: number | undefined;
}) {
  const [page, setPage] = useState(0);
  const [orderedPage, setOrderedPage] = useState<WordListPage>();
  const [recentWords, setRecentWords] = useState<Lemma[]>();
  const [isLoading, setIsLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mode !== 'all') return undefined;

    let active = true;
    setIsLoading(true);
    (async () => {
      const result = await makeIpcCall('getWordListPage', page);
      if (!active) return;
      setOrderedPage(result);
      if (result.page !== page) {
        setPage(result.page);
      }
      setIsLoading(false);
    })().catch((error) => {
      if (active) {
        console.error(error);
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [mode, page]);

  useEffect(() => {
    if (mode !== 'recent') return undefined;

    let active = true;
    setIsLoading(true);
    (async () => {
      const result = await makeIpcCall('getRecentWords');
      if (!active) return;
      setRecentWords(result);
      setIsLoading(false);
    })().catch((error) => {
      if (active) {
        console.error(error);
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [mode]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [mode, page]);

  useEffect(() => {
    if (mode !== 'all' || focusedWordId === undefined) return;

    const focusedPage = Math.floor((focusedWordId - 1) / WORD_LIST_PAGE_SIZE);
    if (focusedPage !== page) {
      setPage(focusedPage);
    }
  }, [focusedWordId, mode, page]);

  const currentPage = orderedPage?.page ?? page;
  const pageCount = orderedPage?.pageCount ?? 1;
  const total = orderedPage?.total ?? 0;
  const pageSize = orderedPage?.pageSize ?? 0;
  const firstItem = total === 0 ? 0 : currentPage * pageSize + 1;
  const lastItem = Math.min(total, (currentPage + 1) * pageSize);

  let header;
  if (mode === 'all') {
    header = (
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            All words
          </div>
          <div className="mt-1 text-sm text-slate-600">
            {orderedPage === undefined
              ? 'Loading…'
              : `Showing ${firstItem}–${lastItem} of ${total} lemmas in learning order.`}
          </div>
        </div>
        {orderedPage !== undefined && pageCount > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous page"
              className="rounded-md bg-slate-500 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={currentPage === 0}
              onClick={() => setPage((value) => Math.max(0, value - 1))}
            >
              Previous
            </button>
            <span className="text-sm text-slate-600">
              Page {currentPage + 1} of {pageCount}
            </span>
            <button
              type="button"
              aria-label="Next page"
              className="rounded-md bg-slate-500 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={currentPage >= pageCount - 1}
              onClick={() =>
                setPage((value) => Math.min(pageCount - 1, value + 1))
              }
            >
              Next
            </button>
          </div>
        )}
      </div>
    );
  } else {
    header = (
      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Recent words
        </div>
      </div>
    );
  }

  let body;
  if (isLoading && orderedPage === undefined && recentWords === undefined) {
    body = <LoadingRows />;
  } else if (mode === 'all') {
    body =
      orderedPage === undefined || orderedPage.items.length === 0 ? (
        <div className="text-center text-slate-600">No words available.</div>
      ) : (
        <div className="space-y-2">
          {orderedPage.items.map((lemma) => (
            <LemmaRow
              key={lemma.wordId}
              lemma={lemma}
              onSelect={onSelect}
              showWordId
            />
          ))}
        </div>
      );
  } else {
    body =
      recentWords === undefined || recentWords.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center text-center text-slate-600">
          <div className="text-base font-medium">No recent words yet</div>
          <div className="mt-1 text-sm">
            Words you encounter during learning will appear here.
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {recentWords.map((lemma) => (
            <LemmaRow
              key={lemma.wordId}
              lemma={lemma}
              onSelect={onSelect}
              showWordId={false}
            />
          ))}
        </div>
      );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 border-b border-slate-400/40 px-6 py-4">
        {header}
      </div>
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
        {body}
      </div>
    </div>
  );
}
