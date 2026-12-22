import { Lemma } from '../dictionary/lemma';
import {
  resolveAudioIpa,
  resolveAudioTarget,
  resolveQuestionAudioSlot,
} from '../audio';

function makeSimpleLemma(): Lemma {
  return {
    word: 'de',
    wordId: 2,
    type: 'preposition',
    standard: 'de',
    english: ['of'],
    german: ['von'],
  };
}

describe('audio targets', () => {
  it('uses the headword IPA when available', () => {
    const lemma: Lemma = {
      word: 'ser',
      wordId: 5,
      type: 'preposition',
      standard: 'ser',
      english: ['to be'],
      german: ['sein'],
      pronunciation: {
        ipa: '/ˈse(ʁ)/',
        region: 'BR',
        source: 'kaikki',
        sourceVersion: '2026-12',
        confidence: 'high',
        origin: 'machine',
      },
    };

    expect(resolveAudioTarget(lemma, 'head', 0)).toEqual({
      ttsText: '/ˈseʁ/',
    });
    expect(resolveAudioIpa(lemma, 'head', 0)).toBe('/ˈse(ʁ)/');
  });

  it('falls back to the headword when it has no IPA', () => {
    expect(resolveAudioTarget(makeSimpleLemma(), 'head', 0)).toEqual({
      ttsText: 'de',
    });
  });

  it('uses the generated headword IPA when no source IPA exists', () => {
    const lemma: Lemma = {
      ...makeSimpleLemma(),
      generatedPronunciation: {
        ipa: '/dʒi/',
        region: 'BR',
        source: 'tinyg2p',
        sourceVersion: '0.2.0',
        confidence: 'medium',
        origin: 'machine',
      },
    };

    expect(resolveAudioTarget(lemma, 'head', 0)).toEqual({
      ttsText: '/dʒi/',
    });
    expect(resolveAudioTarget(lemma, 'standard', 0)).toEqual({
      ttsText: '/dʒi/',
    });
  });

  it('resolves array variants and nested conjugation slots', () => {
    const lemma = {
      ...makeSimpleLemma(),
      standard: ['de', 'desde'],
      type: 'verb',
      conjugation: {
        conjugationForm: 'irregular',
        indicativoPresente: {
          eu: 'sou',
          nós: ['somos', 'existimos'],
        },
      },
    } as unknown as Lemma;

    expect(resolveAudioTarget(lemma, 'standard', 1)).toEqual({
      ttsText: 'desde',
    });
    expect(
      resolveAudioTarget(lemma, 'conjugation.indicativoPresente.nós', 1),
    ).toEqual({
      ttsText: 'existimos',
    });
  });

  it('uses stored form IPA, including array variants', () => {
    const lemma = {
      ...makeSimpleLemma(),
      type: 'verb',
      conjugation: {
        conjugationForm: 'standard',
        indicativoPresente: {
          eu: 'sou',
          nós: ['somos', 'existimos'],
        },
      },
      formPronunciation: {
        conjugation: {
          indicativoPresente: {
            eu: '/ˈsow/',
            nós: ['/ˈsõmus/', '/eziʃˈtimus/'],
          },
        },
      },
    } as unknown as Lemma;

    expect(
      resolveAudioTarget(lemma, 'conjugation.indicativoPresente.eu', 0),
    ).toEqual({
      ttsText: '/ˈsow/',
    });
    expect(
      resolveAudioTarget(lemma, 'conjugation.indicativoPresente.nós', 1),
    ).toEqual({
      ttsText: '/eziʃˈtimus/',
    });
    expect(
      resolveAudioIpa(lemma, 'conjugation.indicativoPresente.nós', 1),
    ).toBe('/eziʃˈtimus/');
  });

  it('returns undefined for display IPA when none is stored', () => {
    expect(resolveAudioIpa(makeSimpleLemma(), 'head', 0)).toBeUndefined();
    expect(resolveAudioIpa(makeSimpleLemma(), 'standard', 0)).toBeUndefined();
  });

  it('expands optional IPA segments for headword and form audio', () => {
    const lemma: Lemma = {
      word: 'arroz',
      wordId: 2737,
      type: 'noun',
      english: ['rice'],
      german: ['Reis'],
      declination: {
        gender: 'male',
        number: 'both',
        maleSingular: 'arroz',
        malePlural: 'arrozes',
      },
      pronunciation: {
        ipa: '/aˈʁo(j)s/',
        region: 'BR',
        source: 'kaikki',
        sourceVersion: '2026-12',
        confidence: 'high',
        origin: 'machine',
      },
      formPronunciation: {
        declination: {
          maleSingular: '/aˈʁo(j)s/',
          malePlural: '/aˈʁɔzis/',
        },
      },
    };

    expect(resolveAudioTarget(lemma, 'head', 0)).toEqual({
      ttsText: '/aˈʁojs/',
    });
    expect(resolveAudioTarget(lemma, 'declination.maleSingular', 0)).toEqual({
      ttsText: '/aˈʁojs/',
    });
    expect(resolveAudioIpa(lemma, 'declination.maleSingular', 0)).toBe(
      '/aˈʁo(j)s/',
    );
    expect(resolveAudioTarget(lemma, 'declination.malePlural', 0)).toEqual({
      ttsText: '/aˈʁɔzis/',
    });
  });

  it('rejects invalid slots and variants', () => {
    expect(() => resolveAudioTarget(makeSimpleLemma(), 'standard', 1)).toThrow(
      /No variant 1/,
    );
    expect(() => resolveAudioTarget(makeSimpleLemma(), 'head', 1)).toThrow(
      /only has one form/,
    );
    expect(() => resolveAudioTarget(makeSimpleLemma(), 'unknown', 0)).toThrow(
      /Unknown audio slot/,
    );
    expect(() => resolveAudioTarget(makeSimpleLemma(), '__proto__', 0)).toThrow(
      /Invalid audio slot/,
    );
  });

  it('uses variant pronunciations for alternative forms', () => {
    const lemma: Lemma = {
      ...makeSimpleLemma(),
      word: 'obrigado',
      type: 'interjection',
      standard: 'obrigado',
      variantPronunciation: {
        obrigada: '/obɾiˈɡadɐ/',
      },
    };

    expect(
      resolveAudioTarget(lemma, 'variantPronunciation.obrigada', 0),
    ).toEqual({
      ttsText: '/obɾiˈɡadɐ/',
    });
    expect(resolveAudioIpa(lemma, 'variantPronunciation.obrigada', 0)).toBe(
      '/obɾiˈɡadɐ/',
    );
  });

  it('resolves derived verbal phrase forms as full phrases', () => {
    const lemma: Lemma = {
      ...makeSimpleLemma(),
      word: 'ir embora',
      type: 'phrase',
      pronunciation: {
        ipa: '/ˈiʁ ẽˈbɔɾɐ/',
        region: 'BR',
        source: 'manual',
        sourceVersion: '8.8f',
        confidence: 'medium',
        origin: 'manual',
      },
      phrase: {
        kind: 'verbal',
        verbWordId: 16,
        suffix: 'embora',
        separator: ' ',
        conjugation: {
          conjugationForm: 'standard',
          infinitivo: 'ir embora',
          indicativoPresente: {
            eu: 'vou embora',
          },
        },
      },
    };

    expect(
      resolveQuestionAudioSlot(
        lemma,
        {
          type: 'verbQuestion',
          questions: [
            'infinitivo',
            { type: 'indicativoPresente', subType: 'eu' },
          ],
        },
        1,
      ),
    ).toBe('phrase.conjugation.indicativoPresente.eu');
    expect(
      resolveAudioTarget(lemma, 'phrase.conjugation.indicativoPresente.eu', 0),
    ).toEqual({
      ttsText: 'vou embora',
    });

    const fixed: Lemma = {
      ...lemma,
      word: 'de cor',
      pronunciation: undefined,
      phrase: {
        kind: 'fixed',
        text: 'de cor',
        standard: 'de cor',
      },
    };
    expect(
      resolveQuestionAudioSlot(
        fixed,
        { type: 'simpleQuestion', questions: undefined },
        0,
      ),
    ).toBe('head');
  });
});

describe('question audio slots', () => {
  it('maps single-gender noun questions by gender and number', () => {
    const maleNoun = {
      ...makeSimpleLemma(),
      type: 'noun',
      declination: {
        gender: 'male',
        number: 'both',
        maleSingular: 'aluno',
        malePlural: 'alunos',
      },
    } as unknown as Lemma;

    expect(
      resolveQuestionAudioSlot(
        maleNoun,
        { type: 'singleGenderNounQuestion', questions: ['singular'] },
        0,
      ),
    ).toBe('declination.maleSingular');
    expect(
      resolveQuestionAudioSlot(
        maleNoun,
        { type: 'singleGenderNounQuestion', questions: ['plural'] },
        0,
      ),
    ).toBe('declination.malePlural');
  });

  it('maps declension questions for nouns and modifiers', () => {
    const bigenderNoun = {
      ...makeSimpleLemma(),
      type: 'noun',
      declination: {
        gender: 'bigender',
        number: 'both',
        maleSingular: 'aluno',
        femaleSingular: 'aluna',
        malePlural: 'alunos',
        femalePlural: 'alunas',
      },
    } as unknown as Lemma;

    expect(
      resolveQuestionAudioSlot(
        bigenderNoun,
        { type: 'declinationQuestion', questions: ['femalePlural'] },
        0,
      ),
    ).toBe('declination.femalePlural');
    expect(
      resolveQuestionAudioSlot(
        { ...makeSimpleLemma(), type: 'adjective' } as unknown as Lemma,
        { type: 'declinationQuestion', questions: ['femaleSingular'] },
        0,
      ),
    ).toBe('femaleSingular');
  });

  it('maps verb and simple questions', () => {
    const verb = {
      ...makeSimpleLemma(),
      type: 'verb',
      conjugation: { conjugationForm: 'irregular' },
    } as unknown as Lemma;

    expect(
      resolveQuestionAudioSlot(
        verb,
        {
          type: 'verbQuestion',
          questions: [
            { type: 'indicativoPresente', subType: 'eu' },
            { type: 'participio', subType: 'maleSingular' },
          ],
        },
        0,
      ),
    ).toBe('conjugation.indicativoPresente.eu');
    expect(
      resolveQuestionAudioSlot(
        verb,
        {
          type: 'verbQuestion',
          questions: [{ type: 'participio', subType: 'maleSingular' }],
        },
        0,
      ),
    ).toBe('conjugation.participio.maleSingular');
    expect(
      resolveQuestionAudioSlot(
        makeSimpleLemma(),
        { type: 'simpleQuestion', questions: undefined },
        0,
      ),
    ).toBe('standard');
  });

  it('returns undefined for an out-of-range question index', () => {
    expect(
      resolveQuestionAudioSlot(
        makeSimpleLemma(),
        { type: 'declinationQuestion', questions: ['maleSingular'] },
        1,
      ),
    ).toBeUndefined();
  });
});
