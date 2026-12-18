import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  parseUsageAnnotations,
  readUsageFile,
  serializeUsageAnnotations,
  writeUsageFile,
} from '../usageFile';

describe('usage files', () => {
  it('parses word-id-keyed annotations and ignores empty notes', () => {
    const annotations = parseUsageAnnotations(
      JSON.stringify({
        5: 'used for the norm',
        23: 'change from the norm',
        24: '   ',
      }),
    );

    expect(annotations).toEqual({
      5: 'used for the norm',
      23: 'change from the norm',
    });
  });

  it.each([
    ['an array', '[]'],
    ['a primitive', '"usage"'],
    ['an invalid key', JSON.stringify({ abc: 'usage' })],
    ['a zero word id', JSON.stringify({ 0: 'usage' })],
    ['a leading-zero word id', JSON.stringify({ '01': 'usage' })],
    ['a non-string note', JSON.stringify({ 5: ['usage'] })],
  ])('rejects %s', (_label, raw) => {
    expect(() => parseUsageAnnotations(raw)).toThrow();
  });

  it('serializes annotations in numeric word-id order', () => {
    const serialized = serializeUsageAnnotations({
      23: 'change from the norm',
      5: 'used for the norm',
      7: '   ',
    });

    expect(serialized).toBe(
      '{\n  "5": "used for the norm",\n  "23": "change from the norm"\n}\n',
    );
  });

  it('round-trips annotations through a file', () => {
    const directory = mkdtempSync(path.join(tmpdir(), 'tucano-usage-'));
    const filePath = path.join(directory, 'usage.json');

    try {
      writeUsageFile(filePath, { 7: 'short', 5: 'used for the norm' });

      expect(readUsageFile(filePath)).toEqual({
        5: 'used for the norm',
        7: 'short',
      });
      expect(readFileSync(filePath, 'utf8')).toBe(
        serializeUsageAnnotations({ 5: 'used for the norm', 7: 'short' }),
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
