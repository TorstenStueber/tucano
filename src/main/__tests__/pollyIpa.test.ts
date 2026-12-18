import { toPollyIpa } from '../pollyIpa';

describe('toPollyIpa', () => {
  it('maps guttural r to the supported Polly phone while preserving taps', () => {
    expect(toPollyIpa('/ˈkaʁu/')).toBe('ˈkaχu');
    expect(toPollyIpa('/ˈkaɾu/')).toBe('ˈkaɾu');
    expect(toPollyIpa('/ˈʁatu/')).toBe('ˈχatu');
  });

  it('normalizes vowels, nasal vowels, glyphs, and syllable dots', () => {
    expect(toPollyIpa('/ˈka.zɐ/')).toBe('ˈka.za');
    expect(toPollyIpa('/ˈɡɾɐ̃.d͡ʒi/')).toBe('ˈgɾã.d͡ʒi');
    expect(toPollyIpa('/ˈmũ.du/')).toBe('ˈmũ.du');
    expect(toPollyIpa('/ẽˌkã.taˈmẽ.tu/')).toBe('ẽˌkã.taˈmẽ.tu');
  });

  it('maps both the vowel and glide nasalization in nasal diphthongs', () => {
    expect(toPollyIpa('/ˈsɐ̃w̃/')).toBe('ˈsãw');
    expect(toPollyIpa('/ˈsɐ̃w/')).toBe('ˈsãw');
    expect(toPollyIpa('/tɐ̃ˈbẽj̃/')).toBe('tãˈbẽj');
  });

  it('handles labialized consonants and compound linking marks', () => {
    expect(toPollyIpa('/ˈkʷɐ̃.tu/')).toBe('ˈkwã.tu');
    expect(toPollyIpa('/su.l‿a.me.ɾiˈkɐ̃.nu/')).toBe('su.la.me.ɾiˈkã.nu');
    expect(toPollyIpa('/ˌsu.pe.ɾ‿ĩ.tẽˈdẽ.t͡ʃi/')).toBe('ˌsu.pe.ɾĩ.tẽˈdẽ.t͡ʃi');
  });

  it('strips IPA delimiters and optional-segment parentheses', () => {
    expect(toPollyIpa('/ˈse(ʁ)/')).toBe('ˈseχ');
  });

  it('covers every standard IPA symbol used by Brazilian Portuguese', () => {
    const standardInventory =
      '/ˈa.ɐ.ɐ̃.e.ẽ.ɛ.i.ĩ.o.õ.ɔ.u.ũ.j.j̃.w.w̃.p.b.t.d.k.ɡ.f.v.s.z.ʃ.ʒ.m.n.ɲ.l.ʎ.ɾ.ʁ.t͡ʃ.d͡ʒ.ʷ.‿/';

    expect(() => toPollyIpa(standardInventory)).not.toThrow();
  });

  it('rejects symbols outside Polly’s pt-BR inventory rather than guessing', () => {
    expect(() => toPollyIpa('/ˈβa/')).toThrow(
      'Unsupported IPA symbols for Polly pt-BR: β',
    );
  });
});
