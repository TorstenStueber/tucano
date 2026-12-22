import { Lemma } from '../shared/dictionary/lemma';
import { addRecentWord } from '../shared/recentWords';
import { getRecentWordIds, storeRecentWordIds } from './store';
import { getWordList } from './wordlist';

export function touchRecentWord(wordId: number): void {
  if (!Number.isInteger(wordId) || wordId <= 0) {
    throw new Error(`Invalid word id: ${wordId}`);
  }

  storeRecentWordIds(addRecentWord(getRecentWordIds(), wordId));
}

export async function getRecentWords(): Promise<Lemma[]> {
  const recentWordIds = getRecentWordIds();
  const wordList = await getWordList();
  const wordsById = new Map(
    wordList.map((lemma) => [lemma.wordId, lemma] as const),
  );

  return recentWordIds
    .map((wordId) => wordsById.get(wordId))
    .filter((lemma): lemma is Lemma => lemma !== undefined);
}
