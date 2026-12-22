import type { Lemma } from '../../shared/dictionary/lemma';
import { getRecentWords, touchRecentWord } from '../recentWords';
import { getRecentWordIds, storeRecentWordIds } from '../store';
import { getWordList } from '../wordlist';

jest.mock('../store', () => ({
  getRecentWordIds: jest.fn(),
  storeRecentWordIds: jest.fn(),
}));

jest.mock('../wordlist', () => ({
  getWordList: jest.fn(),
}));

const mockGetRecentWordIds = getRecentWordIds as jest.MockedFunction<
  typeof getRecentWordIds
>;
const mockStoreRecentWordIds = storeRecentWordIds as jest.MockedFunction<
  typeof storeRecentWordIds
>;
const mockGetWordList = getWordList as jest.MockedFunction<typeof getWordList>;

function makeLemma(wordId: number): Lemma {
  const word = `word${wordId}`;
  return {
    word,
    wordId,
    type: 'preposition',
    standard: word,
    english: [],
    german: [],
  };
}

describe('recent words', () => {
  beforeEach(() => {
    mockGetRecentWordIds.mockReset();
    mockStoreRecentWordIds.mockReset();
    mockGetWordList.mockReset();
  });

  it('moves a touched word to the top and stores the result', () => {
    mockGetRecentWordIds.mockReturnValue([1, 2, 3]);

    touchRecentWord(2);

    expect(mockStoreRecentWordIds).toHaveBeenCalledWith([2, 1, 3]);
  });

  it('rejects invalid word ids', () => {
    expect(() => touchRecentWord(0)).toThrow(/Invalid word id/);
  });

  it('returns recent lemmas in stored order', async () => {
    mockGetRecentWordIds.mockReturnValue([3, 1, 99]);
    mockGetWordList.mockResolvedValue([
      makeLemma(1),
      makeLemma(2),
      makeLemma(3),
    ]);

    await expect(getRecentWords()).resolves.toEqual([
      makeLemma(3),
      makeLemma(1),
    ]);
  });
});
