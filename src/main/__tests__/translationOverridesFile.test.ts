import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  parseTranslationOverrides,
  readTranslationOverrides,
  serializeTranslationOverrides,
  writeTranslationOverrides,
} from '../translationOverridesFile';

describe('translation override files', () => {
  it('parses word-id-keyed translation arrays and normalizes lines', () => {
    const overrides = parseTranslationOverrides(
      JSON.stringify({
        5: [' one ', '', 'two'],
        23: [],
        24: ['three'],
      }),
    );

    expect(overrides).toEqual({
      5: ['one', 'two'],
      24: ['three'],
    });
  });

  it.each([
    ['an array', '[]'],
    ['a primitive', '"translations"'],
    ['an invalid key', JSON.stringify({ abc: ['translation'] })],
    ['a zero word id', JSON.stringify({ 0: ['translation'] })],
    ['a leading-zero word id', JSON.stringify({ '01': ['translation'] })],
    ['a non-array value', JSON.stringify({ 5: 'translation' })],
    ['a non-string entry', JSON.stringify({ 5: ['translation', 7] })],
  ])('rejects %s', (_label, raw) => {
    expect(() => parseTranslationOverrides(raw)).toThrow();
  });

  it('serializes overrides in numeric word-id order', () => {
    const serialized = serializeTranslationOverrides({
      23: ['two'],
      5: ['one'],
      7: [''],
    });

    expect(serialized).toBe(
      '{\n  "5": [\n    "one"\n  ],\n  "23": [\n    "two"\n  ]\n}\n',
    );
  });

  it('round-trips overrides through a file', () => {
    const directory = mkdtempSync(
      path.join(tmpdir(), 'tucano-translation-overrides-'),
    );
    const filePath = path.join(directory, 'english.json');

    try {
      writeTranslationOverrides(filePath, { 7: ['seven'], 5: ['five'] });

      expect(readTranslationOverrides(filePath)).toEqual({
        5: ['five'],
        7: ['seven'],
      });
      expect(readFileSync(filePath, 'utf8')).toBe(
        serializeTranslationOverrides({ 5: ['five'], 7: ['seven'] }),
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
