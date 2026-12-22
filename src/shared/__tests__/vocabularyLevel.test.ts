import { getVocabularyLevelProgress } from '../vocabularyLevel';

const TOTAL = 19616;

describe('getVocabularyLevelProgress', () => {
  it('starts in A1 with the full 750-word range available', () => {
    expect(getVocabularyLevelProgress(0, TOTAL)).toEqual({
      level: 'A1',
      wordsInLevel: 750,
      wordsCompletedInLevel: 0,
      fraction: 0,
    });
  });

  it('shows the A2 example at 1,000 words', () => {
    expect(getVocabularyLevelProgress(1000, TOTAL)).toEqual({
      level: 'A2',
      wordsInLevel: 750,
      wordsCompletedInLevel: 250,
      fraction: 1 / 3,
    });
  });

  it.each([
    [750, 'A1', 750, 750],
    [1500, 'A2', 750, 750],
    [2500, 'B1', 1000, 1000],
    [5000, 'B2', 2500, 2500],
    [9000, 'C1', 4000, 4000],
    [9001, 'C2', 10616, 1],
    [TOTAL, 'C2', 10616, 10616],
  ])(
    'handles boundary count %i',
    (practiced, level, wordsInLevel, wordsCompletedInLevel) => {
      expect(getVocabularyLevelProgress(practiced, TOTAL)).toMatchObject({
        level,
        wordsInLevel,
        wordsCompletedInLevel,
      });
    },
  );

  it('clamps counts outside the word-list range', () => {
    expect(getVocabularyLevelProgress(-10, TOTAL)).toMatchObject({
      level: 'A1',
      wordsCompletedInLevel: 0,
    });
    expect(getVocabularyLevelProgress(TOTAL + 100, TOTAL)).toMatchObject({
      level: 'C2',
      wordsInLevel: 10616,
      wordsCompletedInLevel: 10616,
      fraction: 1,
    });
  });
});
