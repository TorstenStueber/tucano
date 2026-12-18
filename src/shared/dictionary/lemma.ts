import { WordStructure } from './wordStructure';

export type WordId = number;
export type WordVariant = string | string[];
export type WordType = WordStructure<void>['type'];

export interface Pronunciation {
  ipa: string;
  region: 'BR';
  source: 'kaikki' | 'manual';
  sourceVersion: string;
  confidence: 'high' | 'medium';
  origin: 'machine' | 'manual';
}

export interface GeneratedPronunciation {
  ipa: string;
  region: 'BR';
  source: 'tinyg2p';
  sourceVersion: string;
  confidence: 'high' | 'medium';
  origin: 'machine';
}

export type FormPronunciationNode =
  | string
  | FormPronunciationNode[]
  | { [key: string]: FormPronunciationNode };

export type FormPronunciation = {
  [key: string]: FormPronunciationNode;
};

export type Lemma = WordStructure<WordVariant> & {
  word: string;
  wordId: WordId;
  german?: string[];
  english: string[];
  pronunciation?: Pronunciation;
  generatedPronunciation?: GeneratedPronunciation;
  formPronunciation?: FormPronunciation;
};
