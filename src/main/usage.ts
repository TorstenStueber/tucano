import { existsSync } from 'node:fs';
import path from 'node:path';

import { UsageState } from '../shared/usage';
import { getSettings } from './settings';
import { readUsageFile, writeUsageFile } from './usageFile';

let state: UsageState = { usages: {} };

function getUsageFilePath(): string | undefined {
  const { dataDirectory } = getSettings();

  if (dataDirectory === undefined) {
    return undefined;
  }

  return path.join(dataDirectory, 'usage.json');
}

export function loadUsageAnnotations(): UsageState {
  const filePath = getUsageFilePath();

  if (filePath === undefined || !existsSync(filePath)) {
    state = { usages: {} };
    return state;
  }

  try {
    state = { usages: readUsageFile(filePath) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    state = {
      usages: {},
      error: `Could not load ${filePath}: ${message}`,
    };
  }

  return state;
}

export function getUsageState(): UsageState {
  return {
    usages: { ...state.usages },
    error: state.error,
  };
}

export function setUsageAnnotation(wordId: number, usage: string): UsageState {
  if (state.error !== undefined) {
    throw new Error('Fix the usage.json load error before saving annotations.');
  }
  if (!Number.isInteger(wordId) || wordId <= 0) {
    throw new Error(`Invalid word id: ${wordId}`);
  }

  const filePath = getUsageFilePath();
  if (filePath === undefined) {
    throw new Error('No data directory is configured.');
  }

  const nextUsages = { ...state.usages };
  const trimmed = usage.trim();

  if (trimmed.length === 0) {
    delete nextUsages[wordId];
  } else {
    nextUsages[wordId] = trimmed;
  }

  writeUsageFile(filePath, nextUsages);
  state = { usages: nextUsages };
  return getUsageState();
}
