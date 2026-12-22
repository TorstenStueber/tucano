import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { getSettings } from '../settings';
import {
  getTranslationOverridesState,
  loadTranslationOverrides,
  resetTranslationOverride,
  setTranslationOverride,
} from '../translations';
import { parseTranslationOverrides } from '../translationOverridesFile';

jest.mock('../settings', () => ({
  getSettings: jest.fn(),
}));

const mockGetSettings = getSettings as jest.MockedFunction<typeof getSettings>;

describe('translation overrides', () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(path.join(tmpdir(), 'tucano-translation-state-'));
    mockGetSettings.mockReturnValue({ dataDirectory: directory });
    loadTranslationOverrides();
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('loads English and German overrides from their own files', () => {
    writeFileSync(
      path.join(directory, 'english.json'),
      JSON.stringify({ 5: ['one', 'two'] }),
    );
    writeFileSync(
      path.join(directory, 'german.json'),
      JSON.stringify({ 5: ['fünf'] }),
    );

    loadTranslationOverrides();

    expect(getTranslationOverridesState()).toEqual({
      english: { 5: ['one', 'two'] },
      german: { 5: ['fünf'] },
      errors: {},
    });
  });

  it('starts empty when neither override file exists', () => {
    expect(getTranslationOverridesState()).toEqual({
      english: {},
      german: {},
      errors: {},
    });
  });

  it('reports errors per language and blocks saving the broken file', () => {
    writeFileSync(
      path.join(directory, 'english.json'),
      JSON.stringify({ invalid: true }),
    );
    writeFileSync(
      path.join(directory, 'german.json'),
      JSON.stringify({ 5: ['fünf'] }),
    );

    loadTranslationOverrides();

    const state = getTranslationOverridesState();
    expect(state.english).toEqual({});
    expect(state.german).toEqual({ 5: ['fünf'] });
    expect(state.errors.english).toContain('english.json');
    expect(state.errors.german).toBeUndefined();
    expect(() => setTranslationOverride(5, 'english', ['one'])).toThrow(
      /Fix the english\.json load error/,
    );

    setTranslationOverride(5, 'german', ['fünf neu']);
    expect(getTranslationOverridesState().german[5]).toEqual(['fünf neu']);
  });

  it('writes edits, removes an override when it is empty, and resets it', () => {
    setTranslationOverride(5, 'english', [' one ', '', 'two ']);
    setTranslationOverride(5, 'german', ['fünf']);

    const englishPath = path.join(directory, 'english.json');
    const germanPath = path.join(directory, 'german.json');
    expect(getTranslationOverridesState()).toEqual({
      english: { 5: ['one', 'two'] },
      german: { 5: ['fünf'] },
      errors: {},
    });
    expect(
      parseTranslationOverrides(readFileSync(englishPath, 'utf8')),
    ).toEqual({ 5: ['one', 'two'] });
    expect(parseTranslationOverrides(readFileSync(germanPath, 'utf8'))).toEqual(
      { 5: ['fünf'] },
    );

    setTranslationOverride(5, 'english', []);
    expect(getTranslationOverridesState().english).toEqual({});
    expect(
      parseTranslationOverrides(readFileSync(englishPath, 'utf8')),
    ).toEqual({});

    resetTranslationOverride(5, 'german');
    expect(getTranslationOverridesState().german).toEqual({});
    expect(parseTranslationOverrides(readFileSync(germanPath, 'utf8'))).toEqual(
      {},
    );
  });

  it('requires a configured data directory to save', () => {
    mockGetSettings.mockReturnValue({});
    loadTranslationOverrides();

    expect(getTranslationOverridesState()).toEqual({
      english: {},
      german: {},
      errors: {},
    });
    expect(() => setTranslationOverride(5, 'english', ['one'])).toThrow(
      /No data directory is configured/,
    );
  });

  it('rejects invalid languages and word ids', () => {
    expect(() => setTranslationOverride(5, 'french', ['one'])).toThrow(
      /Invalid translation language/,
    );
    expect(() => setTranslationOverride(0, 'english', ['one'])).toThrow(
      /Invalid word id/,
    );
  });
});
