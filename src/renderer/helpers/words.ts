import { Lemma } from '../../shared/dictionary/lemma';

export function describeWordType(lemma: Lemma): string {
  switch (lemma.type) {
    case 'noun':
      return lemma.declination.gender === 'bigender'
        ? 'Noun for both genders'
        : 'Noun';
    case 'verb':
      return 'Verb';
    case 'phrase':
      return 'Phrase';
    case 'preposition':
      return 'Preposition';
    case 'conjunction':
      return 'Conjunction';
    case 'adverb':
      return 'Adverb';
    case 'interjection':
      return 'Interjection';
    case 'numeral':
      return 'Number';
    case 'simplePronoun':
    case 'fullPronoun':
    case 'pluralPronoun':
      return 'Pronoun';

    case 'adjective':
      return 'Adjective';
    case 'determiner':
    case 'invariantDeterminer':
    case 'pluralDeterminer':
      return 'Determiner';
  }

  throw new Error('Unreachable');
}
