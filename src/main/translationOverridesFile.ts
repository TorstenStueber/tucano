import { readFileSync, renameSync, writeFileSync } from 'node:fs';

import {
  normalizeTranslationLines,
  TranslationOverrides,
} from '../shared/translations';

function isWordIdKey(key: string): boolean {
  return /^[1-9]\d*$/.test(key);
}

export function parseTranslationOverrides(raw: string): TranslationOverrides {
  const parsed: unknown = JSON.parse(raw);

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Translation override file must contain a JSON object.');
  }

  const overrides: TranslationOverrides = {};

  for (const [key, value] of Object.entries(parsed)) {
    if (!isWordIdKey(key)) {
      throw new Error(`Invalid word id in translation overrides: ${key}`);
    }
    if (
      !Array.isArray(value) ||
      !value.every((line): line is string => typeof line === 'string')
    ) {
      throw new Error(
        `Invalid translations for word ${key}: expected an array of strings.`,
      );
    }

    const lines = normalizeTranslationLines(value);
    if (lines.length > 0) {
      overrides[Number(key)] = lines;
    }
  }

  return overrides;
}

export function serializeTranslationOverrides(
  overrides: TranslationOverrides,
): string {
  const sorted: TranslationOverrides = {};

  for (const wordId of Object.keys(overrides)
    .map(Number)
    .sort((a, b) => a - b)) {
    const lines = normalizeTranslationLines(overrides[wordId]);
    if (lines.length > 0) {
      sorted[wordId] = lines;
    }
  }

  return `${JSON.stringify(sorted, null, 2)}\n`;
}

export function readTranslationOverrides(
  filePath: string,
): TranslationOverrides {
  return parseTranslationOverrides(readFileSync(filePath, 'utf8'));
}

export function writeTranslationOverrides(
  filePath: string,
  overrides: TranslationOverrides,
): void {
  const tempPath = `${filePath}.${process.pid}.tmp`;

  writeFileSync(tempPath, serializeTranslationOverrides(overrides), 'utf8');
  renameSync(tempPath, filePath);
}
