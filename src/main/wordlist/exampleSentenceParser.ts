import { ExampleSentence, WordId } from '../../shared/dictionary/lemma';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasSinglePlaceholder(sentence: string): boolean {
  return sentence.split('...').length === 2 && !sentence.includes('....');
}

function parseExample(value: unknown, debugString: string): ExampleSentence {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Invalid example sentence at ${debugString}.`);
  }

  const { sentence, answer } = value as {
    sentence?: unknown;
    answer?: unknown;
  };

  if (!isNonEmptyString(sentence) || !hasSinglePlaceholder(sentence)) {
    throw new Error(
      `Example at ${debugString} must contain exactly one "..." placeholder.`,
    );
  }
  if (!isNonEmptyString(answer)) {
    throw new Error(`Example at ${debugString} must have an answer.`);
  }

  return { sentence, answer };
}

export function parseExampleSentences(
  value: unknown,
  wordCount: number,
): Map<WordId, ExampleSentence[]> {
  if (!Array.isArray(value)) {
    throw new Error('Example sentences must be an array.');
  }
  if (value.length !== wordCount) {
    throw new Error(
      `Expected ${wordCount} example entries, got ${value.length}.`,
    );
  }

  const examples = new Map<WordId, ExampleSentence[]>();

  for (const [index, entry] of value.entries()) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      throw new Error(`Invalid example sentence entry at index ${index}.`);
    }

    const { wordId, examples: wordExamples } = entry as {
      wordId?: unknown;
      examples?: unknown;
    };

    if (
      typeof wordId !== 'number' ||
      !Number.isInteger(wordId) ||
      wordId !== index + 1
    ) {
      throw new Error(
        `Invalid word id for example sentences at index ${index}: ${String(
          wordId,
        )}`,
      );
    }
    if (examples.has(wordId)) {
      throw new Error(`Duplicate example sentences for word id ${wordId}.`);
    }
    if (!Array.isArray(wordExamples) || wordExamples.length !== 2) {
      throw new Error(
        `Example sentences for word id ${wordId} must be exactly two entries.`,
      );
    }

    examples.set(wordId, [
      parseExample(wordExamples[0], `word ${wordId} example 1`),
      parseExample(wordExamples[1], `word ${wordId} example 2`),
    ]);
  }

  return examples;
}
