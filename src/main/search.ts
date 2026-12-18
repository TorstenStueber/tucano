import { ReverseIndexItem } from '../shared/dictionary';
import { getIndex } from './wordlist';
import { findWordRange } from './wordlist/search';

export async function searchWord(
  term: string,
  maxNumberOfItems: number,
): Promise<{ initialList: ReverseIndexItem[]; noOMatches: number }> {
  const index = await getIndex();
  const [start, end] = findWordRange(index, term);

  const length = Math.max(0, Math.min(end - start + 1, maxNumberOfItems));

  return {
    initialList: index.slice(start, start + length),
    noOMatches: Math.max(0, end - start + 1),
  };
}
