import {
  InflectionSubypeImperative,
  InflectionSubypeTime,
  InflectionType,
  InflectionTypeDeclination,
  InflectionTypeImperative,
  InflectionTypeTime,
  ReverseIndexItem,
  SearchMatch,
} from '../../shared/dictionary';
import { Lemma, WordVariant } from '../../shared/dictionary/lemma';
import {
  Conjugation,
  WordStructureNoun,
  WordStructurePhrase,
  WordStructurePluralDeterminer,
  WordStructurePluralPronoun,
  WordStructureSimple,
  WordStructureStandardDeclination,
  WordStructureVerb,
} from '../../shared/dictionary/wordStructure';

export function createSearchStructure(wordList: Lemma[]): ReverseIndexItem[] {
  const reverseIndex: ReverseIndexItem[] = [];

  for (const lemma of wordList) {
    const lemmaItems = extractReverseIndexItems(lemma);
    reverseIndex.push(...lemmaItems);
    reverseIndex.push(...extractAliasIndexItems(lemma, lemmaItems));
  }

  reverseIndex.sort((a, b) => {
    if (a.normalized < b.normalized) return -1;
    if (a.normalized > b.normalized) return 1;

    if (a.word < b.word) return -1;
    if (a.word > b.word) return 1;

    const getWordtypePriority = (wordType: Lemma['type']) => {
      switch (wordType) {
        case 'noun':
          return 0;
        case 'verb':
          return 1;
        case 'adjective':
          return 2;
        case 'adverb':
          return 3;
        case 'conjunction':
          return 4;
        case 'determiner':
          return 5;
        case 'invariantDeterminer':
          return 6;
        case 'pluralDeterminer':
          return 7;
        case 'fullPronoun':
          return 8;
        case 'numeral':
          return 9;
        case 'preposition':
          return 10;
        case 'simplePronoun':
          return 11;
        case 'interjection':
          return 12;
        case 'pluralPronoun':
          return 13;
        case 'phrase':
          return 14;
      }

      throw new Error('Unreachable');
    };

    return (
      getWordtypePriority(a.lemma.type) - getWordtypePriority(b.lemma.type)
    );
  });

  return reverseIndex;
}

type HandleUnexpectedSymbol = 'error' | 'remove';

export function normalizeWord(
  word: string,
  onUnexpectedSymbol: HandleUnexpectedSymbol = 'error',
) {
  let normalized = word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-]/g, ' ');

  if (onUnexpectedSymbol === 'error') {
    if (/[^a-z ]/.test(normalized)) {
      throw new Error(`Word cannot be normalized:  ${word}`);
    }
  } else {
    normalized = normalized.replace(/[^a-z ]/g, '');
  }

  return normalized;
}

// The returned range is inclusive. A result with start > end means no match.
export function findWordRange(
  index: ReverseIndexItem[],
  word: string,
): [number, number] {
  const normalizedWord = normalizeWord(word, 'remove');

  if (index.length === 0) return [0, -1];
  if (normalizedWord.length === 0 && word.length > 0) return [0, -1];

  // Find the first entry that is not smaller than the query.
  let lower = 0;
  let upper = index.length;
  while (lower < upper) {
    const mid = Math.floor((lower + upper) / 2);
    if (index[mid].normalized < normalizedWord) {
      lower = mid + 1;
    } else {
      upper = mid;
    }
  }

  if (
    lower === index.length ||
    !index[lower].normalized.startsWith(normalizedWord)
  ) {
    return [0, -1];
  }

  // Prefix matches are contiguous. Find the last one.
  const start = lower;
  upper = index.length - 1;
  while (lower < upper) {
    const mid = Math.ceil((lower + upper) / 2);
    if (index[mid].normalized.startsWith(normalizedWord)) {
      lower = mid;
    } else {
      upper = mid - 1;
    }
  }

  return [start, lower];
}

function extractReverseIndexItems(lemma: Lemma): ReverseIndexItem[] {
  switch (lemma.type) {
    case 'noun':
      return extractReverseIndexItemsNoun(lemma);

    case 'verb':
      return extractReverseIndexItemsVerb(lemma);

    case 'phrase':
      return extractReverseIndexItemsPhrase(lemma);

    case 'preposition':
    case 'conjunction':
    case 'adverb':
    case 'interjection':
    case 'numeral':
    case 'simplePronoun':
    case 'invariantDeterminer':
      return extractReverseIndexItemsSimple(lemma);

    case 'adjective':
    case 'determiner':
    case 'fullPronoun':
      return extractReverseIndexItemsDeclination(lemma);

    case 'pluralPronoun':
      return extractReverseIndexItemsPluralPronoun(lemma);

    case 'pluralDeterminer':
      return extractReverseIndexItemsPluralDeterminer(lemma);
  }

  throw new Error('Unreachable');
}

function appendReverseIndexItems(
  list: ReverseIndexItem[],
  inflectionType: InflectionType,
  lemma: Lemma,
  word: WordVariant | undefined,
) {
  if (word === undefined) return;

  if (typeof word === 'string') {
    list.push({
      inflectionType,
      lemma,
      word,
      normalized: normalizeWord(word),
      match: 'form',
    });

    return;
  }

  word.forEach((wordVariant) =>
    list.push({
      inflectionType,
      lemma,
      word: wordVariant,
      normalized: normalizeWord(wordVariant),
      match: 'form',
    }),
  );
}

function extractReverseIndexItemsNoun(
  lemma: Lemma & WordStructureNoun<WordVariant>,
): ReverseIndexItem[] {
  const result: ReverseIndexItem[] = [];

  const append = (entry: InflectionTypeDeclination) => {
    appendReverseIndexItems(result, entry, lemma, lemma.declination[entry]);
  };

  append('maleSingular');
  append('femaleSingular');
  append('malePlural');
  append('femalePlural');

  return result;
}

function extractReverseIndexItemsVerb(
  lemma: Lemma & WordStructureVerb<WordVariant>,
): ReverseIndexItem[] {
  return extractReverseIndexItemsConjugation(lemma, lemma.conjugation);
}

function extractReverseIndexItemsConjugation(
  lemma: Lemma,
  conjugation: Conjugation<WordVariant>,
): ReverseIndexItem[] {
  const result: ReverseIndexItem[] = [];

  const appendSimple = (entry: 'infinitivo' | 'gerundio') => {
    appendReverseIndexItems(result, entry, lemma, conjugation[entry]);
  };

  appendSimple('infinitivo');
  appendSimple('gerundio');

  const appendParticipio = (entry: InflectionTypeDeclination) => {
    appendReverseIndexItems(
      result,
      { type: 'participio', subType: entry },
      lemma,
      conjugation.participio?.[entry],
    );
  };

  appendParticipio('maleSingular');
  appendParticipio('femaleSingular');
  appendParticipio('malePlural');
  appendParticipio('femalePlural');

  const appendTime = (entry: InflectionTypeTime) => {
    const append = (subEntry: InflectionSubypeTime) => {
      appendReverseIndexItems(
        result,
        { type: entry, subType: subEntry },
        lemma,
        conjugation[entry]?.[subEntry],
      );
    };

    append('eu');
    append('ele');
    append('nós');
    append('eles');
  };

  const appendImperative = (entry: InflectionTypeImperative) => {
    const append = (subEntry: InflectionSubypeImperative) => {
      appendReverseIndexItems(
        result,
        { type: entry, subType: subEntry },
        lemma,
        conjugation[entry]?.[subEntry],
      );
    };

    append('ele');
    append('nós');
    append('eles');
  };

  appendTime('indicativoPresente');
  appendTime('indicativoPreteritoImperfeito');
  appendTime('indicativoPreteritoPerfeito');
  appendTime('indicativoPreteritoMaisQuePerfeito');
  appendTime('futuroDePresente');
  appendTime('futuroDePreterito');
  appendTime('subjunctivoPresente');
  appendTime('subjunctivoPreteritoImperfeito');
  appendTime('subjunctivoFuturo');
  appendTime('infinitivoPessoal');

  appendImperative('imperativoAfirmativo');
  appendImperative('imperativoNegativo');

  return result;
}

function extractReverseIndexItemsPhrase(
  lemma: Lemma & WordStructurePhrase<WordVariant>,
): ReverseIndexItem[] {
  if (lemma.phrase.kind === 'fixed') {
    const result: ReverseIndexItem[] = [];
    appendReverseIndexItems(result, 'simple', lemma, lemma.phrase.standard);
    return result;
  }

  return extractReverseIndexItemsConjugation(lemma, lemma.phrase.conjugation);
}

function extractAliasIndexItems(
  lemma: Lemma,
  baseItems: ReverseIndexItem[],
): ReverseIndexItem[] {
  const { metadata } = lemma;
  if (metadata === undefined) return [];

  const occupiedNormalized = new Set(baseItems.map((item) => item.normalized));
  const result: ReverseIndexItem[] = [];

  const append = (
    word: string,
    match: SearchMatch,
    condition?: string,
  ): void => {
    const normalized = normalizeWord(word);
    if (occupiedNormalized.has(normalized)) return;

    occupiedNormalized.add(normalized);
    result.push({
      word,
      normalized,
      lemma,
      inflectionType: 'simple',
      match,
      condition,
    });
  };

  metadata.aliases?.forEach((alias) => append(alias, 'alias'));
  metadata.searchAliases?.forEach((alias) => append(alias, 'searchAlias'));
  metadata.contextualAliases?.forEach((alias) =>
    append(alias.form, 'contextualAlias', alias.condition),
  );

  return result;
}

function extractReverseIndexItemsSimple(
  lemma: Lemma & WordStructureSimple<WordVariant>,
): ReverseIndexItem[] {
  const result: ReverseIndexItem[] = [];

  appendReverseIndexItems(result, 'simple', lemma, lemma.standard);

  return result;
}

function extractReverseIndexItemsDeclination(
  lemma: Lemma & WordStructureStandardDeclination<WordVariant>,
): ReverseIndexItem[] {
  const result: ReverseIndexItem[] = [];

  const append = (entry: InflectionTypeDeclination) => {
    appendReverseIndexItems(result, entry, lemma, lemma[entry]);
  };

  append('maleSingular');
  append('femaleSingular');
  append('malePlural');
  append('femalePlural');

  return result;
}

function extractReverseIndexItemsPluralPronoun(
  lemma: Lemma & WordStructurePluralPronoun<WordVariant>,
): ReverseIndexItem[] {
  const result: ReverseIndexItem[] = [];

  const append = (entry: 'malePlural' | 'femalePlural') => {
    appendReverseIndexItems(result, entry, lemma, lemma[entry]);
  };

  append('malePlural');
  append('femalePlural');

  return result;
}

function extractReverseIndexItemsPluralDeterminer(
  lemma: Lemma & WordStructurePluralDeterminer<WordVariant>,
): ReverseIndexItem[] {
  const result: ReverseIndexItem[] = [];

  const append = (entry: 'malePlural' | 'femalePlural') => {
    appendReverseIndexItems(result, entry, lemma, lemma[entry]);
  };

  append('malePlural');
  append('femalePlural');

  return result;
}
