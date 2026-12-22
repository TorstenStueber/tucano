import type { WordMetadata } from './metadata';
import { WordStructure } from './wordStructure';

export type WordId = number;
export type WordVariant = string | string[];
export type WordType = WordStructure<void>['type'];

export type PronunciationSource = 'kaikki' | 'tinyg2p' | 'manual';

interface PronunciationBase {
  ipa: string;
  region: 'BR';
  source: PronunciationSource;
  sourceVersion: string;
  confidence: 'high' | 'medium';
  origin: 'machine' | 'manual';
}

export type Pronunciation = PronunciationBase;
export type GeneratedPronunciation = PronunciationBase;

export type FormPronunciationNode =
  | string
  | FormPronunciationNode[]
  | { [key: string]: FormPronunciationNode };

export type FormPronunciation = {
  [key: string]: FormPronunciationNode;
};

export interface ExampleSentence {
  sentence: string;
  answer: string;
}

export type Lemma = WordStructure<WordVariant> & {
  word: string;
  wordId: WordId;
  german: string[];
  english: string[];
  metadata?: WordMetadata;
  examples?: ExampleSentence[];
  pronunciation?: Pronunciation;
  generatedPronunciation?: GeneratedPronunciation;
  variantPronunciation?: Record<string, string>;
  formPronunciation?: FormPronunciation;
};
