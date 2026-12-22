import type { WordId } from './lemma';

export interface ContextualAlias {
  form: string;
  condition: string;
}

export interface WordUsageNote {
  usage: string;
  en: string;
  de: string;
}

export interface WordMetadata {
  wordId: WordId;
  aliases?: string[];
  searchAliases?: string[];
  contextualAliases?: ContextualAlias[];
  otherReadingIds?: WordId[];
  usageReferenceIds?: WordId[];
  usageNotes?: WordUsageNote[];
  guidance?: string;
}
