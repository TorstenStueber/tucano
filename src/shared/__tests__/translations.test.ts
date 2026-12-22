import {
  normalizeTranslationLines,
  parseTranslationText,
} from '../translations';

describe('translation helpers', () => {
  it('trims lines and drops empty values', () => {
    expect(normalizeTranslationLines([' one ', '', 'two', '   '])).toEqual([
      'one',
      'two',
    ]);
  });

  it('splits textarea text on new lines', () => {
    expect(parseTranslationText('one\r\ntwo\n\n three ')).toEqual([
      'one',
      'two',
      'three',
    ]);
  });
});
