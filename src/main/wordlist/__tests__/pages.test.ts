import type { Lemma } from '../../../shared/dictionary/lemma';
import { getWordList } from '../index';
import { getWordListPage, getWordListTotal, getWordsByIds } from '../pages';

jest.mock('../index', () => ({
  getWordList: jest.fn(),
}));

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

describe('getWordListPage', () => {
  beforeEach(() => {
    mockGetWordList.mockReset();
    mockGetWordList.mockResolvedValue(
      Array.from({ length: 101 }, (_, index) => makeLemma(index + 1)),
    );
  });

  it('returns 100 lemmas per page in word-list order', async () => {
    const first = await getWordListPage(0);
    expect(first.items).toHaveLength(100);
    expect(first.items[0].wordId).toBe(1);
    expect(first.total).toBe(101);
    expect(first.pageCount).toBe(2);
    expect(first.pageSize).toBe(100);

    const last = await getWordListPage(1);
    expect(last.items).toHaveLength(1);
    expect(last.items[0].wordId).toBe(101);
  });

  it('clamps a page beyond the end to the last page', async () => {
    const page = await getWordListPage(99);
    expect(page.page).toBe(1);
    expect(page.items).toHaveLength(1);
  });

  it('rejects invalid page numbers', async () => {
    await expect(getWordListPage(-1)).rejects.toThrow(/Invalid word list page/);
    await expect(getWordListPage(1.5)).rejects.toThrow(
      /Invalid word list page/,
    );
  });

  it('returns the total number of words', async () => {
    await expect(getWordListTotal()).resolves.toBe(101);
  });

  it('returns requested words by id in requested order', async () => {
    const words = await getWordsByIds([3, 999, 1]);

    expect(words.map((word) => word.wordId)).toEqual([3, 1]);
  });
});
