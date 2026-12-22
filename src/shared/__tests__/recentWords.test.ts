import {
  addRecentWord,
  normalizeRecentWordIds,
  RECENT_WORD_LIMIT,
} from '../recentWords';

describe('recent words', () => {
  it('starts empty and keeps only unique positive word ids', () => {
    expect(normalizeRecentWordIds(undefined)).toEqual([]);
    expect(normalizeRecentWordIds([3, 'x', 0, -1, 3, 7])).toEqual([3, 7]);
  });

  it('moves an existing word to the top without duplicating it', () => {
    expect(addRecentWord([1, 2, 3], 2)).toEqual([2, 1, 3]);
    expect(addRecentWord([1, 2, 3], 4)).toEqual([4, 1, 2, 3]);
  });

  it('keeps at most 50 words', () => {
    const recent = Array.from(
      { length: RECENT_WORD_LIMIT },
      (_, index) => index + 1,
    );
    const updated = addRecentWord(recent, 999);

    expect(updated).toHaveLength(RECENT_WORD_LIMIT);
    expect(updated[0]).toBe(999);
    expect(updated).not.toContain(RECENT_WORD_LIMIT);
  });
});
