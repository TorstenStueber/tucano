import { WordId } from './dictionary/lemma';

export type TranslationLanguage = 'english' | 'german';
export type TranslationOverrides = Record<WordId, string[]>;

export interface TranslationOverridesState {
  english: TranslationOverrides;
  german: TranslationOverrides;
  errors: Partial<Record<TranslationLanguage, string>>;
}

export function normalizeTranslationLines(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((line): line is string => typeof line === 'string')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function parseTranslationText(value: string): string[] {
  return normalizeTranslationLines(value.split(/\r?\n/));
}
