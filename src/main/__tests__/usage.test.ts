import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { getSettings } from '../settings';
import {
  getUsageState,
  loadUsageAnnotations,
  setUsageAnnotation,
} from '../usage';
import { parseUsageAnnotations } from '../usageFile';

jest.mock('../settings', () => ({
  getSettings: jest.fn(),
}));

const mockGetSettings = getSettings as jest.MockedFunction<typeof getSettings>;

describe('usage annotations', () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(path.join(tmpdir(), 'tucano-usage-state-'));
    mockGetSettings.mockReturnValue({ dataDirectory: directory });
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('loads annotations from usage.json', () => {
    writeFileSync(
      path.join(directory, 'usage.json'),
      JSON.stringify({ 5: 'used for the norm' }),
    );

    loadUsageAnnotations();

    expect(getUsageState()).toEqual({
      usages: { 5: 'used for the norm' },
      error: undefined,
    });
  });

  it('starts empty when usage.json does not exist', () => {
    loadUsageAnnotations();

    expect(getUsageState()).toEqual({ usages: {}, error: undefined });
  });

  it('surfaces malformed usage files and blocks saving', () => {
    const filePath = path.join(directory, 'usage.json');
    writeFileSync(filePath, '{"invalid": true}');

    loadUsageAnnotations();

    const state = getUsageState();
    expect(state.usages).toEqual({});
    expect(state.error).toContain(filePath);
    expect(() => setUsageAnnotation(5, 'used for the norm')).toThrow(
      /Fix the usage\.json load error/,
    );
  });

  it('writes edits and clears annotations when saving an empty note', () => {
    loadUsageAnnotations();

    setUsageAnnotation(5, 'used for the norm');
    setUsageAnnotation(7, 'optional note');

    const filePath = path.join(directory, 'usage.json');
    expect(parseUsageAnnotations(readFileSync(filePath, 'utf8'))).toEqual({
      5: 'used for the norm',
      7: 'optional note',
    });

    setUsageAnnotation(7, '   ');

    expect(getUsageState().usages).toEqual({ 5: 'used for the norm' });
    expect(parseUsageAnnotations(readFileSync(filePath, 'utf8'))).toEqual({
      5: 'used for the norm',
    });
  });

  it('requires a configured data directory to save', () => {
    mockGetSettings.mockReturnValue({});
    loadUsageAnnotations();

    expect(() => setUsageAnnotation(5, 'used for the norm')).toThrow(
      /No data directory is configured/,
    );
  });
});
