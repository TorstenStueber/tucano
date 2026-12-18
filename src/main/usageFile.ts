import { readFileSync, renameSync, writeFileSync } from 'node:fs';

import { UsageAnnotations } from '../shared/usage';

function isWordIdKey(key: string): boolean {
  return /^[1-9]\d*$/.test(key);
}

export function parseUsageAnnotations(raw: string): UsageAnnotations {
  const parsed: unknown = JSON.parse(raw);

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('usage.json must contain a JSON object.');
  }

  const annotations: UsageAnnotations = {};

  for (const [key, value] of Object.entries(parsed)) {
    if (!isWordIdKey(key)) {
      throw new Error(`Invalid word id in usage.json: ${key}`);
    }
    if (typeof value !== 'string') {
      throw new Error(`Invalid usage note for word ${key}: expected a string.`);
    }
    if (value.trim().length > 0) {
      annotations[Number(key)] = value;
    }
  }

  return annotations;
}

export function serializeUsageAnnotations(usages: UsageAnnotations): string {
  const sorted: UsageAnnotations = {};

  for (const wordId of Object.keys(usages)
    .map(Number)
    .sort((a, b) => a - b)) {
    const value = usages[wordId];
    if (value !== undefined && value.trim().length > 0) {
      sorted[wordId] = value;
    }
  }

  return `${JSON.stringify(sorted, null, 2)}\n`;
}

export function readUsageFile(filePath: string): UsageAnnotations {
  return parseUsageAnnotations(readFileSync(filePath, 'utf8'));
}

export function writeUsageFile(
  filePath: string,
  usages: UsageAnnotations,
): void {
  const tempPath = `${filePath}.${process.pid}.tmp`;

  writeFileSync(tempPath, serializeUsageAnnotations(usages), 'utf8');
  renameSync(tempPath, filePath);
}
