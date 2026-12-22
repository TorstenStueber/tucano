import { Lemma } from '../../shared/dictionary/lemma';
import { Progress } from '../../shared/unit';
import { makeInitialProgress } from '../progress';
import { replaceTranslationOverridesState } from '../translationOverridesState';
import compileUnit from '../unit';
import { getWordList } from '../wordlist';

jest.mock('../store', () => ({
  getCurrentUnit: jest.fn(),
  getProgress: jest.fn(),
  removeUndoPoint: jest.fn(),
  storeCurrentUnit: jest.fn(),
}));

jest.mock('../wordlist', () => ({
  getWordList: jest.fn(),
}));

const mockGetWordList = getWordList as jest.MockedFunction<typeof getWordList>;

const word: Lemma = {
  word: 'a',
  wordId: 1,
  type: 'preposition',
  standard: 'a',
  english: ['to'],
  german: [],
};

const progress: Progress = {
  [word.wordId]: makeInitialProgress(word),
};

describe('compileUnit source translation', () => {
  beforeEach(() => {
    mockGetWordList.mockReset();
    mockGetWordList.mockResolvedValue([word]);
    replaceTranslationOverridesState({
      english: {},
      german: {},
      errors: {},
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('uses a German override when choosing the source language', async () => {
    replaceTranslationOverridesState({
      english: {},
      german: { 1: ['nach'] },
      errors: {},
    });
    jest.spyOn(Math, 'random').mockReturnValue(0);

    const unit = await compileUnit(1, progress);

    expect(unit[0].sourceTranslation).toBe('german');
  });

  it('keeps English as the source when there is no German translation', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);

    const unit = await compileUnit(1, progress);

    expect(unit[0].sourceTranslation).toBe('english');
  });
});
