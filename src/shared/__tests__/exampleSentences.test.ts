import {
  completeExampleSentence,
  splitExampleSentence,
} from '../exampleSentences';

describe('example sentences', () => {
  it('reconstructs the complete sentence with the exact answer', () => {
    expect(
      completeExampleSentence({
        sentence: 'Abre ... porta, por favor.',
        answer: 'a',
      }),
    ).toBe('Abre a porta, por favor.');
    expect(
      completeExampleSentence({
        sentence: '... três cadeiras vazias na sala.',
        answer: 'Há',
      }),
    ).toBe('Há três cadeiras vazias na sala.');
  });

  it('splits an inflected answer around the placeholder', () => {
    expect(
      splitExampleSentence({
        sentence: 'Cadê ... óculos que deixei aqui?',
        answer: 'os',
      }),
    ).toEqual({
      before: 'Cadê ',
      answer: 'os',
      after: ' óculos que deixei aqui?',
    });
  });

  it('preserves capitalized and accented answers', () => {
    expect(
      splitExampleSentence({
        sentence: '..., você salvou meu dia!',
        answer: 'Obrigado',
      }),
    ).toEqual({
      before: '',
      answer: 'Obrigado',
      after: ', você salvou meu dia!',
    });
    expect(
      splitExampleSentence({
        sentence: '... três cadeiras vazias na sala.',
        answer: 'Há',
      }),
    ).toEqual({
      before: '',
      answer: 'Há',
      after: ' três cadeiras vazias na sala.',
    });
  });
});
