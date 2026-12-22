export const RECENT_WORD_LIMIT = 50;

export function normalizeRecentWordIds(value: unknown): number[] {
  if (!Array.isArray(value)) return [];

  const result: number[] = [];
  for (const wordId of value) {
    if (
      typeof wordId === 'number' &&
      Number.isInteger(wordId) &&
      wordId > 0 &&
      !result.includes(wordId)
    ) {
      result.push(wordId);
      if (result.length === RECENT_WORD_LIMIT) break;
    }
  }
  return result;
}

export function addRecentWord(
  recent: readonly number[],
  wordId: number,
): number[] {
  return [wordId, ...recent.filter((id) => id !== wordId)].slice(
    0,
    RECENT_WORD_LIMIT,
  );
}
