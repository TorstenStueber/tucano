import { Lemma } from '../dictionary/lemma';
import { resolveAudioTarget } from '../audio';

function makeSimpleLemma(): Lemma {
  return {
    word: 'de',
    wordId: 2,
    type: 'preposition',
    standard: 'de',
    english: ['of'],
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
  });

  it('expands optional IPA segments for headword and form audio', () => {
    const lemma: Lemma = {
      word: 'arroz',
      wordId: 2737,
      type: 'noun',
      english: ['rice'],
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
});
