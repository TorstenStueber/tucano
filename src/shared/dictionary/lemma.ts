import { WordStructure } from './wordStructure';

export type WordId = string;
export type WordVariant = string | string[];
export type WordType = WordStructure<void>['type'];

export type Lemma = WordStructure<WordVariant> & {
  word: string;
  wordId: WordId;
  usage: string | undefined;
  german: string[];
  english: string[];
};
