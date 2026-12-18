import { WordId } from './dictionary/lemma';

export type UsageAnnotations = Record<WordId, string>;

export interface UsageState {
  usages: UsageAnnotations;
  error?: string;
}
