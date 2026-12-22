import { renderToStaticMarkup } from 'react-dom/server';
import ExampleSentenceText from '../ExampleSentenceText';

describe('ExampleSentenceText', () => {
  it('renders the capitalized answer in the complete sentence', () => {
    const html = renderToStaticMarkup(
      <ExampleSentenceText
        example={{
          sentence: '..., você salvou meu dia!',
          answer: 'Obrigado',
        }}
        showAnswer
      />,
    );

    expect(html).toContain(
      '<span class="font-semibold text-slate-900">Obrigado</span>',
    );
    expect(html).toContain(', você salvou meu dia!');
  });

  it('renders inflected answers with diacritics', () => {
    const html = renderToStaticMarkup(
      <ExampleSentenceText
        example={{
          sentence: 'Cadê ... óculos que deixei aqui?',
          answer: 'os',
        }}
        showAnswer
      />,
    );

    expect(html).toContain(
      'Cadê <span class="font-semibold text-slate-900">os</span> óculos que deixei aqui?',
    );
  });

  it('keeps the ellipsis in training mode', () => {
    const html = renderToStaticMarkup(
      <ExampleSentenceText
        example={{
          sentence: '..., você salvou meu dia!',
          answer: 'Obrigado',
        }}
        showAnswer={false}
      />,
    );

    expect(html).toBe('..., você salvou meu dia!');
    expect(html).not.toContain('Obrigado');
  });
});
