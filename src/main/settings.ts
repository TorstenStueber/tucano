import { accessSync, constants, statSync } from 'node:fs';
import path from 'node:path';

import Store from 'electron-store';

import { Settings } from '../shared/settings';

const store = new Store({ name: 'settings' });

export function getSettings(): Settings {
  const dataDirectory = store.get('dataDirectory');

  return {
    dataDirectory:
      typeof dataDirectory === 'string' && dataDirectory.length > 0
        ? dataDirectory
        : undefined,
  };
}

export function setDataDirectory(dataDirectory: string): Settings {
  const trimmed = dataDirectory.trim();
  if (trimmed.length === 0) {
    throw new Error('Choose a data directory.');
  }

  const resolved = path.resolve(trimmed);

  let stats: ReturnType<typeof statSync>;
  try {
    stats = statSync(resolved);
  } catch {
    throw new Error(`The data directory does not exist: ${resolved}`);
  }

  if (!stats.isDirectory()) {
    throw new Error(`The data directory is not a directory: ${resolved}`);
  }

  try {
    accessSync(resolved, constants.R_OK);
    accessSync(resolved, constants.W_OK);
  } catch {
    throw new Error(
      `The data directory is not readable and writable: ${resolved}`,
    );
  }

  store.set('dataDirectory', resolved);
  return getSettings();
}
