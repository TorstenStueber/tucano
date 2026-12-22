import { existsSync } from 'node:fs';
import path from 'node:path';

import {
  normalizeTranslationLines,
  TranslationLanguage,
  TranslationOverridesState,
} from '../shared/translations';
import { getSettings } from './settings';
import {
  getTranslationOverrides,
  getTranslationOverridesError,
  getTranslationOverridesState,
  replaceTranslationOverridesState,
  setTranslationOverrides,
} from './translationOverridesState';
import {
  readTranslationOverrides,
  writeTranslationOverrides,
} from './translationOverridesFile';

const OVERRIDE_FILES: Record<TranslationLanguage, string> = {
  english: 'english.json',
  german: 'german.json',
};

const LANGUAGES: TranslationLanguage[] = ['english', 'german'];

function getOverrideFilePath(
  language: TranslationLanguage,
): string | undefined {
  const { dataDirectory } = getSettings();
  if (dataDirectory === undefined) return undefined;

  return path.join(dataDirectory, OVERRIDE_FILES[language]);
}

function assertLanguage(
  language: string,
): asserts language is TranslationLanguage {
  if (language !== 'english' && language !== 'german') {
    throw new Error(`Invalid translation language: ${language}`);
  }
}

function assertWordId(wordId: number): void {
  if (!Number.isInteger(wordId) || wordId <= 0) {
    throw new Error(`Invalid word id: ${wordId}`);
  }
}

function assertCanSave(language: TranslationLanguage): string {
  if (getTranslationOverridesError(language) !== undefined) {
    throw new Error(
      `Fix the ${OVERRIDE_FILES[language]} load error before saving translations.`,
    );
  }

  const filePath = getOverrideFilePath(language);
  if (filePath === undefined) {
    throw new Error('No data directory is configured.');
  }

  return filePath;
}

export function loadTranslationOverrides(): TranslationOverridesState {
  const next: TranslationOverridesState = {
    english: {},
    german: {},
    errors: {},
  };
  const { dataDirectory } = getSettings();

  if (dataDirectory !== undefined) {
    for (const language of LANGUAGES) {
      const filePath = path.join(dataDirectory, OVERRIDE_FILES[language]);
      if (existsSync(filePath)) {
        try {
          next[language] = readTranslationOverrides(filePath);
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          next.errors[language] = `Could not load ${filePath}: ${message}`;
        }
      }
    }
  }

  replaceTranslationOverridesState(next);
  return getTranslationOverridesState();
}

export { getTranslationOverridesState };

export function setTranslationOverride(
  wordId: number,
  language: string,
  translations: string[],
): TranslationOverridesState {
  assertLanguage(language);
  assertWordId(wordId);
  const filePath = assertCanSave(language);
  const lines = normalizeTranslationLines(translations);
  const next = getTranslationOverrides(language);

  if (lines.length === 0) {
    delete next[wordId];
  } else {
    next[wordId] = lines;
  }

  writeTranslationOverrides(filePath, next);
  setTranslationOverrides(language, next);
  return getTranslationOverridesState();
}

export function resetTranslationOverride(
  wordId: number,
  language: string,
): TranslationOverridesState {
  assertLanguage(language);
  assertWordId(wordId);
  const filePath = assertCanSave(language);
  const next = getTranslationOverrides(language);

  delete next[wordId];
  writeTranslationOverrides(filePath, next);
  setTranslationOverrides(language, next);
  return getTranslationOverridesState();
}
