import type { ExampleSentence } from './dictionary/lemma';

const PLACEHOLDER = '...';

export function completeExampleSentence(example: ExampleSentence): string {
  return example.sentence.replace(PLACEHOLDER, example.answer);
}

export function splitExampleSentence(example: ExampleSentence): {
  before: string;
  answer: string;
  after: string;
} {
  const placeholderIndex = example.sentence.indexOf(PLACEHOLDER);
  if (placeholderIndex < 0) {
    return { before: example.sentence, answer: '', after: '' };
  }

  return {
    before: example.sentence.slice(0, placeholderIndex),
    answer: example.answer,
    after: example.sentence.slice(placeholderIndex + PLACEHOLDER.length),
  };
}
