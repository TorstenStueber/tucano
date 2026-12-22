import type { ReverseIndexItem } from '../../../shared/dictionary';
import type { Lemma } from '../../../shared/dictionary/lemma';
import { createSearchStructure, findWordRange, normalizeWord } from '../search';

function makeIndexItem(word: string): ReverseIndexItem {
  return {
    word,
    normalized: normalizeWord(word),
    lemma: {
      word,
      wordId: 1,
      type: 'preposition',
      standard: word,
      english: [],
      german: [],
    },
    inflectionType: 'simple',
    match: 'form',
  };
}

function makeIndex(words: string[]): ReverseIndexItem[] {
  return words.map(makeIndexItem).sort((a, b) => {
    if (a.normalized < b.normalized) return -1;
    if (a.normalized > b.normalized) return 1;
    return 0;
  });
}

describe('normalizeWord', () => {
  it('lowercases words, removes accents and replaces hyphens', () => {
    expect(normalizeWord('Guarda-Chuva')).toBe('guarda chuva');
    expect(normalizeWord('Ação')).toBe('acao');
    expect(normalizeWord('Ampère')).toBe('ampere');
    expect(normalizeWord('Première')).toBe('premiere');
  });

  it('throws for unsupported symbols by default', () => {
    expect(() => normalizeWord('Ação!')).toThrow();
  });

  it('removes unsupported symbols when requested', () => {
    expect(normalizeWord('Ação!', 'remove')).toBe('acao');
  });
});

describe('findWordRange', () => {
  const index = makeIndex(['a', 'casa', 'casal', 'casar', 'dado']);

  it('returns the full index for an empty query', () => {
    expect(findWordRange(index, '')).toEqual([0, 4]);
  });

  it('returns the inclusive range of all matching prefixes', () => {
    expect(findWordRange(index, 'casa')).toEqual([1, 3]);
    expect(findWordRange(index, 'casal')).toEqual([2, 2]);
    expect(findWordRange(index, 'c')).toEqual([1, 3]);
    expect(findWordRange(index, 'dado')).toEqual([4, 4]);
  });

  it('normalizes the query before searching', () => {
    const accentedIndex = makeIndex(['a', 'ação', 'açougue']);
    expect(findWordRange(accentedIndex, 'AÇÃO')).toEqual([1, 1]);
  });

  it('does not match words that merely contain the query', () => {
    expect(findWordRange(index, 'asa')).toEqual([0, -1]);
  });

  it('returns an empty range when no word has the prefix', () => {
    expect(findWordRange(index, 'b')).toEqual([0, -1]);
  });

  it('returns an empty range when the query is smaller than every word', () => {
    expect(findWordRange(index, ' ')).toEqual([0, -1]);
  });

  it('returns an empty range when the query is greater than every word', () => {
    expect(findWordRange(index, 'zzzzz')).toEqual([0, -1]);
  });

  it('returns an empty range when the query has no searchable characters', () => {
    expect(findWordRange(index, 'ü')).toEqual([0, -1]);
  });

  it('returns an empty range for an empty index', () => {
    expect(findWordRange([], 'casa')).toEqual([0, -1]);
  });
});

describe('createSearchStructure', () => {
  const lemma: Lemma = {
    word: 'catorze',
    wordId: 1,
    type: 'preposition',
    standard: 'catorze',
    english: ['fourteen'],
    german: ['vierzehn'],
    metadata: {
      wordId: 1,
      aliases: ['quatorze'],
      searchAliases: ['quatorze-old'],
      contextualAliases: [
        { form: 'quatorze-fem', condition: 'Only in the feminine.' },
        { form: 'catorze', condition: 'Already indexed as the headword.' },
      ],
    },
  };

  it('indexes accepted, search-only and conditional variants separately', () => {
    const items = createSearchStructure([lemma]);

    expect(items.find((item) => item.word === 'catorze')?.match).toBe('form');
    expect(items.find((item) => item.word === 'quatorze')?.match).toBe('alias');
    expect(items.find((item) => item.word === 'quatorze-old')?.match).toBe(
      'searchAlias',
    );
    expect(items.find((item) => item.word === 'quatorze-fem')).toMatchObject({
      match: 'contextualAlias',
      condition: 'Only in the feminine.',
    });
  });

  it('does not add a variant that normalizes to an existing form', () => {
    const items = createSearchStructure([lemma]);

    expect(
      items.filter(
        (item) =>
          item.normalized === 'catorze' && item.match === 'contextualAlias',
      ),
    ).toHaveLength(0);
  });
});
