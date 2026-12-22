import { parseExampleSentences } from '../exampleSentenceParser';

const examples = [
  { sentence: 'Abre ... porta, por favor.', answer: 'a' },
  { sentence: 'Cadê ... óculos que deixei aqui?', answer: 'os' },
];

describe('parseExampleSentences', () => {
  it('maps each complete word entry to its two examples verbatim', () => {
    const parsed = parseExampleSentences(
      [
        { wordId: 1, examples },
        {
          wordId: 2,
          examples: [
            { sentence: '... é importante.', answer: 'Isso' },
            { sentence: 'Não vi ... ontem.', answer: 'ninguém' },
          ],
        },
      ],
      2,
    );

    expect(parsed.get(1)).toEqual(examples);
    expect(parsed.get(2)).toEqual([
      { sentence: '... é importante.', answer: 'Isso' },
      { sentence: 'Não vi ... ontem.', answer: 'ninguém' },
    ]);
  });

  it('rejects incomplete or misordered datasets', () => {
    expect(() => parseExampleSentences([], 1)).toThrow(/Expected 1/);
    expect(() => parseExampleSentences([{ wordId: 2, examples }], 1)).toThrow(
      /Invalid word id/,
    );
    expect(() =>
      parseExampleSentences(
        [
          { wordId: 2, examples },
          { wordId: 1, examples },
        ],
        2,
      ),
    ).toThrow(/Invalid word id/);
  });

  it.each([
    ['a non-array root', { 1: examples }, 1],
    ['a non-object entry', ['not an entry'], 1],
    ['a word id out of range', [{ wordId: 2, examples }], 2],
    ['a non-integer word id', [{ wordId: 1.5, examples }], 1],
    [
      'an examples value that is not an array',
      [{ wordId: 1, examples: 'Abra ... a porta.' }],
      1,
    ],
    ['fewer than two examples', [{ wordId: 1, examples: [examples[0]] }], 1],
    [
      'more than two examples',
      [{ wordId: 1, examples: [...examples, examples[0]] }],
      1,
    ],
    [
      'a non-object example',
      [{ wordId: 1, examples: [examples[0], 'text'] }],
      1,
    ],
    [
      'an example without a placeholder',
      [
        {
          wordId: 1,
          examples: [examples[0], { sentence: 'Abra a porta.', answer: 'a' }],
        },
      ],
      1,
    ],
    [
      'an example with two placeholders',
      [
        {
          wordId: 1,
          examples: [
            examples[0],
            { sentence: '... e ... depois.', answer: 'a' },
          ],
        },
      ],
      1,
    ],
    [
      'an example with four dots',
      [
        {
          wordId: 1,
          examples: [
            examples[0],
            { sentence: 'Abre .... porta.', answer: 'a' },
          ],
        },
      ],
      1,
    ],
    [
      'an empty answer',
      [
        {
          wordId: 1,
          examples: [examples[0], { sentence: 'Abre ... porta.', answer: '' }],
        },
      ],
      1,
    ],
    [
      'a non-string answer',
      [
        {
          wordId: 1,
          examples: [examples[0], { sentence: 'Abre ... porta.', answer: 1 }],
        },
      ],
      1,
    ],
  ])('rejects %s', (_label, value, wordCount) => {
    expect(() => parseExampleSentences(value, wordCount)).toThrow();
  });
});
