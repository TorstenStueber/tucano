import { WORD_LIST_PAGE_SIZE, WordListPage } from '../../shared/wordList';
import { Lemma } from '../../shared/dictionary/lemma';
import { getWordList } from './index';

export async function getWordListPage(page: number): Promise<WordListPage> {
  if (!Number.isInteger(page) || page < 0) {
    throw new Error(`Invalid word list page: ${page}.`);
  }

  const words = await getWordList();
  const pageCount = Math.max(1, Math.ceil(words.length / WORD_LIST_PAGE_SIZE));
  const resolvedPage = Math.min(page, pageCount - 1);
  const start = resolvedPage * WORD_LIST_PAGE_SIZE;

  return {
    items: words.slice(start, start + WORD_LIST_PAGE_SIZE),
    total: words.length,
    page: resolvedPage,
    pageCount,
    pageSize: WORD_LIST_PAGE_SIZE,
  };
}

export async function getWordListTotal(): Promise<number> {
  const words = await getWordList();
  return words.length;
}

export async function getWordsByIds(wordIds: number[]): Promise<Lemma[]> {
  const wordsById = new Map(
    (await getWordList()).map((word) => [word.wordId, word] as const),
  );

  return wordIds
    .map((wordId) => wordsById.get(wordId))
    .filter((word): word is Lemma => word !== undefined);
}
